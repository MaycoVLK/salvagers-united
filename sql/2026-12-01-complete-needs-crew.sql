-- =====================================================================
-- COURIERS UNITED · Un job / event ne peut être marqué « terminé » que si au moins un joueur l'a rejoint
-- (hors auteur et co-organisateur). Sans participant, il reste possible de l'annuler.
-- Évite de gonfler les stats (carrière, classement) avec des jobs vides.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create or replace function public.cu_job_crew_count(j public.jobs)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.job_takers t
   where t.job_id = j.id
     and t.taker_id <> j.poster_id
     and (j.cohost_id is null or t.taker_id <> j.cohost_id)
     and t.status in ('accepted','submitted','approved','validated')
$$;

create or replace function public.job_set_status(p_job uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; t record;
begin
  if p_status not in ('cancelled','completed') then raise exception 'bad_status'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found or not public.cu_job_can_manage(j) then raise exception 'not_poster'; end if;
  -- annuler : réservé à l'auteur ; terminer : auteur ou co-organisateur
  if p_status = 'cancelled' and j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  if j.status in ('cancelled','completed') then raise exception 'already_closed'; end if;
  -- terminer : il faut au moins un joueur inscrit (sinon : annuler)
  if p_status = 'completed' and public.cu_job_crew_count(j) = 0 then raise exception 'no_participant'; end if;
  -- event terminé : les participants approuvés obtiennent leur mission réussie (sauf l'organisateur lui-même)
  if p_status = 'completed' and public.cu_job_is_group(j) then
    update public.job_takers set status = 'validated', updated_at = now()
     where job_id = p_job and status = 'approved' and taker_id <> j.poster_id;
  end if;
  update public.jobs set status = p_status, updated_at = now() where id = p_job;
  if j.cohost_id is not null and auth.uid() = j.cohost_id then perform public.cu_job_notify(j.poster_id, p_job); end if;
  for t in select taker_id from public.job_takers where job_id = p_job and taker_id <> j.poster_id
            and status in ('accepted','submitted','rejected','approved','validated') loop
    perform public.cu_job_notify(t.taker_id, p_job);
  end loop;
  return 'ok';
end $$;
revoke execute on function public.cu_job_crew_count(public.jobs) from public, anon, authenticated;
