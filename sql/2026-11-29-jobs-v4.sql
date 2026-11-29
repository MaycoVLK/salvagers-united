-- =====================================================================
-- COURIERS UNITED · Jobs v4 : l'organisateur d'un event peut prendre une place à bord
-- À lancer après Jobs v3. Ré-exécutable sans risque.
-- =====================================================================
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
  if prev is not null and prev <> 'abandoned' then raise exception 'already_taken'; end if;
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

create or replace function public.job_abandon(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; sk text; j public.jobs;
begin
  select status, ship_key into st, sk from public.job_takers where job_id = p_job and taker_id = me for update;
  if st is null or st not in ('accepted','rejected','submitted') then raise exception 'not_taker'; end if;
  update public.job_takers set status = 'abandoned', updated_at = now() where job_id = p_job and taker_id = me;
  update public.jobs set taken = greatest(taken - 1, 0),
         ships = case when sk is null or ships is null then ships else public.cu_job_ship_add(ships, sk, -1) end,
         status = case when status = 'full' then 'open' else status end, updated_at = now()
   where id = p_job returning * into j;
  if j.poster_id <> me then perform public.cu_job_notify(j.poster_id, p_job); end if;
  return 'ok';
end $$;
grant execute on function public.job_abandon(uuid) to authenticated;
