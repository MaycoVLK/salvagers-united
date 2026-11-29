-- =====================================================================
-- COURIERS UNITED · Jobs v6 : events — « Approuver » ≠ mission réussie
-- Pour un event (et toute opération avec vaisseaux) :
--   - « Approuver » confirme seulement la participation du joueur (statut « approved ») :
--     ça ne compte PAS encore dans sa carrière de Jobber et ça ne termine pas l'event ;
--   - « Event terminé » (l'organisateur) : les joueurs approuvés obtiennent leur mission
--     réussie (statut « validated », qui compte dans la carrière Jobber).
-- Les autres jobs ne changent pas (une preuve validée = mission réussie).
-- À lancer après Jobs v5. Ré-exécutable sans risque.
-- =====================================================================

alter table public.job_takers drop constraint if exists job_takers_status_check;
alter table public.job_takers add constraint job_takers_status_check
  check (status in ('accepted','submitted','approved','validated','rejected','abandoned'));

-- un job « de groupe » : event, ou opération avec vaisseaux
create or replace function public.cu_job_is_group(j public.jobs)
returns boolean language sql immutable as $$ select j.category = 'event' or j.ships is not null $$;

-- VALIDER / APPROUVER / REFUSER un joueur (auteur du job uniquement)
create or replace function public.job_review(p_job uuid, p_taker uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; nvalid int; grp boolean;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  grp := public.cu_job_is_group(j);
  update public.job_takers
     set status = case when not p_ok then 'rejected' when grp then 'approved' else 'validated' end, updated_at = now()
   where job_id = p_job and taker_id = p_taker and status in ('submitted','accepted');
  if not found then raise exception 'nothing_to_review'; end if;
  -- job classique : terminé automatiquement quand toutes les places sont validées (comme avant)
  if not grp then
    select count(*) into nvalid from public.job_takers where job_id = p_job and status = 'validated';
    if p_ok and nvalid >= j.slots then
      update public.jobs set status = 'completed', updated_at = now() where id = p_job;
    end if;
  end if;
  perform public.cu_job_notify(p_taker, p_job);
  return 'ok';
end $$;

-- ANNULER / TERMINER (auteur du job uniquement)
create or replace function public.job_set_status(p_job uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; t record;
begin
  if p_status not in ('cancelled','completed') then raise exception 'bad_status'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  if j.status in ('cancelled','completed') then raise exception 'already_closed'; end if;
  -- event terminé : les participants approuvés obtiennent leur mission réussie (sauf l'organisateur lui-même)
  if p_status = 'completed' and public.cu_job_is_group(j) then
    update public.job_takers set status = 'validated', updated_at = now()
     where job_id = p_job and status = 'approved' and taker_id <> j.poster_id;
  end if;
  update public.jobs set status = p_status, updated_at = now() where id = p_job;
  for t in select taker_id from public.job_takers where job_id = p_job and taker_id <> j.poster_id
            and status in ('accepted','submitted','rejected','approved','validated') loop
    perform public.cu_job_notify(t.taker_id, p_job);
  end loop;
  return 'ok';
end $$;

-- ABANDONNER : aussi possible quand la participation est approuvée
create or replace function public.job_abandon(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; sk text; j public.jobs;
begin
  select status, ship_key into st, sk from public.job_takers where job_id = p_job and taker_id = me for update;
  if st is null or st not in ('accepted','rejected','submitted','approved') then raise exception 'not_taker'; end if;
  update public.job_takers set status = 'abandoned', updated_at = now() where job_id = p_job and taker_id = me;
  update public.jobs set taken = greatest(taken - 1, 0),
         ships = case when sk is null or ships is null then ships else public.cu_job_ship_add(ships, sk, -1) end,
         status = case when status = 'full' then 'open' else status end, updated_at = now()
   where id = p_job returning * into j;
  if j.poster_id <> me then perform public.cu_job_notify(j.poster_id, p_job); end if;
  return 'ok';
end $$;

-- équipage visible (site + Discord) : les participants approuvés en font partie
create or replace function public.job_roster(p_job uuid)
returns table (ship_key text, handle text, status text)
language sql stable security definer set search_path = public as $$
  select t.ship_key, coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), t.status
    from public.job_takers t left join public.profiles p on p.id = t.taker_id
   where t.job_id = p_job and t.status in ('accepted','submitted','approved','validated')
   order by t.created_at
$$;

-- statistiques : une participation approuvée est « en cours », pas encore réussie
create or replace function public.job_stats(p_user uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'posted',     (select count(*) from public.jobs j where j.poster_id = p_user and j.status <> 'cancelled'),
    'completed',  (select count(*) from public.jobs j where j.poster_id = p_user and j.status = 'completed'),
    'paid',       (select coalesce(sum(j.reward),0) from public.job_takers t join public.jobs j on j.id = t.job_id where j.poster_id = p_user and t.status = 'validated' and t.taker_id <> p_user),
    'active',     (select count(*) from public.job_takers t where t.taker_id = p_user and t.status in ('accepted','submitted','rejected','approved')),
    'validated',  (select count(*) from public.job_takers t join public.jobs j on j.id = t.job_id where t.taker_id = p_user and t.status = 'validated' and j.poster_id <> p_user),
    'earned',     (select coalesce(sum(j.reward),0) from public.job_takers t join public.jobs j on j.id = t.job_id where t.taker_id = p_user and t.status = 'validated' and j.poster_id <> p_user),
    'abandoned',  (select count(*) from public.job_takers t where t.taker_id = p_user and t.status = 'abandoned')
  );
$$;
grant execute on function public.job_stats(uuid) to anon, authenticated;

-- rattrapage : les joueurs déjà « validés » sur un event encore en cours redeviennent « approuvés »
-- (ils obtiendront leur mission réussie quand l'event sera marqué comme terminé)
update public.job_takers t set status = 'approved', updated_at = now()
  from public.jobs j
 where j.id = t.job_id and t.status = 'validated' and j.status in ('open','full')
   and (j.category = 'event' or j.ships is not null);
