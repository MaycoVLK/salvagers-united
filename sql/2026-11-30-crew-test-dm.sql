-- =====================================================================
-- COURIERS UNITED · Test des MP du bot Discord (admins du site uniquement)
-- Le bouton « Tester le MP du bot » (Jobs › Équipage dispo, visible des admins) envoie un MP
-- à l'admin qui clique, et dit précisément ce qui bloque si ça ne passe pas.
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================
create or replace function public.crew_test_dm()
returns jsonb language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare uid uuid := auth.uid(); did text; r extensions.http_response; ch text;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid and role = 'admin') then
    return jsonb_build_object('ok', false, 'step', 'not_admin');
  end if;
  if not exists (select 1 from cu_private.discord_bot where id = 1 and enabled) then
    return jsonb_build_object('ok', false, 'step', 'no_bot');
  end if;
  select coalesce(i.identity_data->>'sub', i.provider_id) into did
    from auth.identities i where i.user_id = uid and i.provider = 'discord' limit 1;
  if did is null then return jsonb_build_object('ok', false, 'step', 'no_discord'); end if;
  r := cu_private.discord_api('POST', '/users/@me/channels', jsonb_build_object('recipient_id', did));
  if r is null or r.status not between 200 and 299 then
    return jsonb_build_object('ok', false, 'step', 'dm_channel', 'status', r.status, 'detail', left(r.content, 200));
  end if;
  ch := (r.content::jsonb)->>'id';
  r := cu_private.discord_api('POST', '/channels/' || ch || '/messages', jsonb_build_object(
    'content', '✅ Test message from the **Couriers United** bot. Crew availability DMs work!'));
  if r is null or r.status not between 200 and 299 then
    return jsonb_build_object('ok', false, 'step', 'dm_send', 'status', r.status, 'detail', left(r.content, 200));
  end if;
  return jsonb_build_object('ok', true);
exception when others then
  return jsonb_build_object('ok', false, 'step', 'error', 'detail', sqlerrm);
end $$;
revoke all on function public.crew_test_dm() from public, anon;
grant execute on function public.crew_test_dm() to authenticated;
