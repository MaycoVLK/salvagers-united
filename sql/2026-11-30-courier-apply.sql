-- =====================================================================
-- COURIERS UNITED · Candidature coursier avec message + charte
-- - le joueur envoie un message de motivation et accepte la charte du coursier ;
-- - chaque admin reçoit la candidature dans sa messagerie, avec « Accepter » / « Refuser » ;
-- - le joueur reçoit la réponse dans sa messagerie (et le badge coursier si c'est accepté).
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

alter table public.profiles add column if not exists courier_app_msg text;
alter table public.profiles add column if not exists courier_app_at timestamptz;

-- Postuler (joueur connecté)
create or replace function public.courier_apply(p_msg text, p_charter boolean)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); p public.profiles; m text := trim(coalesce(p_msg, '')); a record; mid uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into p from public.profiles where id = me;
  if not found then raise exception 'no_profile'; end if;
  if coalesce(p.is_courier, false) then raise exception 'already_courier'; end if;
  if p.courier_request = 'pending' then raise exception 'already_pending'; end if;
  if p.courier_app_at is not null and p.courier_app_at > now() - interval '24 hours' and p.courier_request = 'rejected' then raise exception 'too_soon'; end if;
  if not coalesce(p_charter, false) then raise exception 'charter_required'; end if;
  if char_length(m) < 40 then raise exception 'message_too_short'; end if;
  m := left(m, 1200);
  update public.profiles set courier_request = 'pending', courier_app_msg = m, courier_app_at = now() where id = me;
  -- tous les admins (le candidat lui-même seulement s'il est le seul admin, pour pouvoir tester)
  for a in select id from public.profiles where role = 'admin'
             and (id <> me or not exists (select 1 from public.profiles x where x.role = 'admin' and x.id <> me)) loop
    insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, a.id, '::capp::' || jsonb_build_object('m', m)::text)
    returning id into mid;
    insert into public.notifications (user_id, category, ref_id) values (a.id, 'direct_message', mid);
    insert into public.notifications (user_id, category, ref_id) values (a.id, 'admin_courier_app', me);
  end loop;
  return 'ok';
end $$;
revoke all on function public.courier_apply(text, boolean) from public, anon;
grant execute on function public.courier_apply(text, boolean) to authenticated;

-- Accepter / refuser (admin) : le joueur reçoit la réponse dans sa messagerie
create or replace function public.courier_review(p_user uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mid uuid;
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role = 'admin') then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'no_profile'; end if;
  if p_ok then
    update public.profiles set is_courier = true, courier_request = 'accepted' where id = p_user;
  else
    update public.profiles set courier_request = 'rejected' where id = p_user;
  end if;
  insert into public.direct_messages (sender_id, recipient_id, content)
  values (me, p_user, '::cdec::' || jsonb_build_object('ok', p_ok)::text)
  returning id into mid;
  insert into public.notifications (user_id, category, ref_id) values (p_user, 'direct_message', mid);
  -- les notifications « candidature » des admins sont traitées
  update public.notifications set read = true where category = 'admin_courier_app' and ref_id = p_user and read = false;
  return 'ok';
end $$;
revoke all on function public.courier_review(uuid, boolean) from public, anon;
grant execute on function public.courier_review(uuid, boolean) to authenticated;
