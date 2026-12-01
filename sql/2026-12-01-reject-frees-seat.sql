-- =====================================================================
-- COURIERS UNITED · Event / opération à vaisseaux : refuser un joueur libère son siège
-- (avant : le joueur disparaissait de l'équipage mais le vaisseau restait compté plein, ex. 3/3).
-- Le joueur refusé peut ensuite rejoindre un autre vaisseau.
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

-- 3) REJOINDRE : un joueur refusé sur un event peut reprendre une place (un autre vaisseau, ou le même si l'organisateur le souhaite)
create or replace function public.job_accept(p_job uuid, p_ship text default null)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid(); prev text; msg_id uuid; sh jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'job_not_found'; end if;
  -- l'organisateur peut prendre une place, seulement sur un job avec vaisseaux (event, flotte)
  if j.poster_id = me and j.ships is null then raise exception 'own_job'; end if;
  if j.status <> 'open' then raise exception 'job_not_open'; end if;
  select status into prev from public.job_takers where job_id = p_job and taker_id = me;
  -- déjà inscrit ; exception : un joueur refusé sur un event peut retenter sur un autre vaisseau
  if prev is not null and prev <> 'abandoned' and not (prev = 'rejected' and public.cu_job_is_group(j)) then raise exception 'already_taken'; end if;
  if j.taken >= j.slots then raise exception 'job_full'; end if;
  if j.ships is not null then
    if p_ship is null then raise exception 'ship_required'; end if;
    select value into sh from jsonb_array_elements(j.ships) where value->>'k' = p_ship;
    if sh is null then raise exception 'ship_not_found'; end if;
    if coalesce((sh->>'taken')::int, 0) >= coalesce((sh->>'slots')::int, 1) then raise exception 'ship_full'; end if;
  else
    p_ship := null;
  end if;
  insert into public.job_takers (job_id, taker_id, status, ship_key) values (p_job, me, 'accepted', p_ship)
    on conflict (job_id, taker_id) do update set status = 'accepted', ship_key = p_ship, proof_url = null, proof_note = null, updated_at = now();
  update public.jobs set taken = taken + 1,
         ships = case when p_ship is null then ships else public.cu_job_ship_add(ships, p_ship, 1) end,
         status = case when taken + 1 >= slots then 'full' else 'open' end, updated_at = now()
   where id = p_job;
  -- le co-organisateur est prévenu aussi
  if j.cohost_id is not null and j.cohost_id <> me then perform public.cu_job_notify(j.cohost_id, p_job); end if;
  if j.poster_id = me then return 'ok'; end if;   -- pas de notification ni de message à soi-même
  perform public.cu_job_notify(j.poster_id, p_job);
  begin
    insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, j.poster_id, '::job::' || jsonb_build_object('a', 'accept', 'id', j.id, 't', j.title, 'c', j.category, 'r', j.reward, 'p', j.is_pirate,
              's', (select value->>'name' from jsonb_array_elements(coalesce(j.ships, '[]'::jsonb)) where value->>'k' = p_ship))::text)
    returning id into msg_id;
    insert into public.notifications (user_id, category, ref_id) values (j.poster_id, 'direct_message', msg_id);
  exception when others then null;
  end;
  return 'ok';
end $$;
grant execute on function public.job_accept(uuid, text) to authenticated;

-- 4) remise à plat : places prises recalculées depuis l'équipage réel (events / jobs à vaisseaux encore ouverts)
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
