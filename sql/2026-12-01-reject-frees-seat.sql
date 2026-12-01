-- =====================================================================
-- COURIERS UNITED · Event / opération à vaisseaux : refuser un joueur libère son siège
-- (avant : le joueur disparaissait de l'équipage mais le vaisseau restait compté plein, ex. 3/3).
-- + remise à plat des compteurs de places des events existants.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

-- 1) VALIDER / APPROUVER / REFUSER un joueur
create or replace function public.job_review(p_job uuid, p_taker uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; nvalid int; grp boolean; sk text;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or not public.cu_job_can_manage(j) then raise exception 'not_poster'; end if;
  if p_taker = auth.uid() then raise exception 'self_review'; end if;   -- on ne s'approuve pas soi-même
  grp := public.cu_job_is_group(j);
  update public.job_takers
     set status = case when not p_ok then 'rejected' when grp then 'approved' else 'validated' end, updated_at = now()
   where job_id = p_job and taker_id = p_taker and status in ('submitted','accepted')
  returning ship_key into sk;
  if not found then raise exception 'nothing_to_review'; end if;
  -- event / vaisseaux : un joueur refusé libère sa place (et celle de son vaisseau)
  if grp and not p_ok then
    update public.jobs set taken = greatest(taken - 1, 0),
           ships = case when sk is null or ships is null then ships else public.cu_job_ship_add(ships, sk, -1) end,
           status = case when status = 'full' then 'open' else status end, updated_at = now()
     where id = p_job;
  end if;
  -- job classique : terminé automatiquement quand toutes les places sont validées (comme avant)
  if not grp then
    select count(*) into nvalid from public.job_takers where job_id = p_job and status = 'validated';
    if p_ok and nvalid >= j.slots then
      update public.jobs set status = 'completed', updated_at = now() where id = p_job;
    end if;
  end if;
  perform public.cu_job_notify(p_taker, p_job);
  if j.cohost_id is not null and auth.uid() = j.cohost_id then perform public.cu_job_notify(j.poster_id, p_job); end if;
  return 'ok';
end $$;

-- 2) ABANDONNER : un joueur déjà refusé sur un event n'occupe plus de place, on ne la libère pas une 2e fois
create or replace function public.job_abandon(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; sk text; j public.jobs; held boolean;
begin
  select status, ship_key into st, sk from public.job_takers where job_id = p_job and taker_id = me for update;
  if st is null or st not in ('accepted','rejected','submitted','approved') then raise exception 'not_taker'; end if;
  select * into j from public.jobs where id = p_job for update;
  held := not (st = 'rejected' and public.cu_job_is_group(j));
  update public.job_takers set status = 'abandoned', updated_at = now() where job_id = p_job and taker_id = me;
  if held then
    update public.jobs set taken = greatest(taken - 1, 0),
           ships = case when sk is null or ships is null then ships else public.cu_job_ship_add(ships, sk, -1) end,
           status = case when status = 'full' then 'open' else status end, updated_at = now()
     where id = p_job returning * into j;
  end if;
  if j.poster_id <> me then perform public.cu_job_notify(j.poster_id, p_job); end if;
  return 'ok';
end $$;

-- 3) remise à plat : places prises recalculées depuis l'équipage réel (events / jobs à vaisseaux encore ouverts)
with crew as (
  select j.id,
         (select count(*) from public.job_takers t where t.job_id = j.id and t.status in ('accepted','submitted','approved','validated')) as n,
         (select jsonb_agg(jsonb_set(e.s, '{taken}', to_jsonb(
                   (select count(*) from public.job_takers t where t.job_id = j.id and t.ship_key = e.s->>'k'
                       and t.status in ('accepted','submitted','approved','validated'))::int)) order by e.ord)
            from jsonb_array_elements(j.ships) with ordinality as e(s, ord)) as ships
    from public.jobs j
   where j.ships is not null and j.status in ('open','full')
)
update public.jobs j
   set taken = c.n, ships = c.ships,
       status = case when c.n >= j.slots then 'full' else 'open' end, updated_at = now()
  from crew c
 where j.id = c.id and (j.taken <> c.n or j.ships is distinct from c.ships);
