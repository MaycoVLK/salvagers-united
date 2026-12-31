-- Démarrage en un seul appel (31/12/2026) : ouvrir le site faisait environ 35 lectures et presque autant de demandes
-- d'autorisation du navigateur, soit près de 70 lignes dans les logs Supabase (1 Go par mois en gratuit).
-- « security invoker » : lit avec les droits du joueur, les règles de lecture (RLS) s'appliquent comme avant. N'écrit rien.
-- Le site marche aussi sans cette fonction (cu-boot.js refait alors les lectures une par une). Peut être relancé sans risque.
create or replace function public.cu_boot(p_ov boolean default false)
returns jsonb language plpgsql stable security invoker set search_path to 'public' as $function$
declare me uuid := auth.uid(); o jsonb; rad jsonb; lfg jsonb; inq jsonb; ofr jsonb; bpr jsonb; req jsonb; ord jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.started_at), '[]') into lfg from (select * from crew_lfg where expires_at > now() order by started_at limit 60) t;
  o := jsonb_build_object('uid', me, 'crew_lfg', lfg,
    'profile', (select to_jsonb(p) from profiles p where p.id = me),
    'user_blocks', (select coalesce(jsonb_agg(jsonb_build_object('blocked', blocked)), '[]') from user_blocks where blocker = me),
    'refinery_jobs', (select coalesce(jsonb_agg(to_jsonb(t) order by t.ends_at), '[]') from (select id, location, material, scu, ends_at, ack_at, created_at from refinery_jobs where ack_at is null) t),
    'notifications', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select category, ref_id from notifications where user_id = me and read = false limit 1000) t),
    'jobs', (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') from (select * from jobs where status <> 'cancelled' order by created_at desc limit 300) t),
    'job_takers', (select coalesce(jsonb_agg(to_jsonb(t) order by t.updated_at desc), '[]') from job_takers t where taker_id = me),
    'seller_achievements', (select coalesce(jsonb_agg(jsonb_build_object('key', key)), '[]') from seller_achievements where seller_id = me),
    'courier_achievements', (select coalesce(jsonb_agg(jsonb_build_object('key', key)), '[]') from courier_achievements where courier_id = me),
    'job_achievements', (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'unlocked_at', unlocked_at)), '[]') from job_achievements where user_id = me),
    'explorer_achievements', (select coalesce(jsonb_agg(jsonb_build_object('key', key)), '[]') from explorer_achievements where user_id = me),
    'job_stats', job_stats(me), 'explorer_stats', explorer_stats(me));
  if p_ov then
    return o || jsonb_build_object(
      'n_courier', (select count(*) from orders where courier_id = me and status = 'delivered'),
      'n_seller', (select count(*) from orders where seller_id = me and order_type = 'marketplace' and status = 'delivered'),
      'n_deals', (select count(*) from marketplace_inquiries where seller_id = me and status = 'completed' and order_id is null));
  end if;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.reviewed_at desc), '[]') into rad from (select id, owner_id, name, genre, cover_key, tracks, reviewed_at from player_radios where status = 'approved' order by reviewed_at desc limit 60) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') into req from (select id, seller_id, item_name, price, created_at from resource_requests where status = 'open' order by created_at desc limit 60) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') into inq from (select id, buyer_id, listing_id, snap_item_name, snap_price, offer_price, created_at from marketplace_inquiries where seller_id = me and status in ('pending', 'countered') order by created_at desc limit 10) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') into ofr from (select id, seller_id, client_id, price, created_at from resource_offers where client_id = me and status in ('pending', 'countered') order by created_at desc limit 10) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') into bpr from (select id, buyer_id, price, created_at from blueprint_requests where seller_id = me and status in ('pending', 'countered') order by created_at desc limit 10) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') into ord from orders t where client_id = me;
  return o || jsonb_build_object('player_radios', rad, 'resource_requests', req, 'marketplace_inquiries', inq, 'resource_offers', ofr, 'blueprint_requests', bpr, 'orders', ord,
    'my_radio', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from player_radios t where owner_id = me),
    'my_listings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select id, item_name from marketplace_listings where seller_id = me and is_deleted = false limit 100) t),
    'my_shop', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select id, shop_name, logo_url, theme_color, texture, frame from marketplace_shops where id = me) t),
    'shop_upvotes', (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]') from (select id, created_at from shop_upvotes where seller_id = me and client_id <> me order by created_at desc limit 50) t),
    'order_removals', (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at), '[]') from order_removals t where client_id = me and seen = false),
    'org_me', org_me(), 'org_brief', org_brief(), 'org_places', org_places(), 'org_zones', org_zones(), 'frame_base', frame_base(), 'public_activity', public_activity(),
    -- les noms affichés par ces mêmes lectures
    'people', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (select id, rsi_handle, discord_username, avatar_url, ship_class, ship_name, is_courier from profiles where id::text in (
        select x->>'owner_id' from jsonb_array_elements(rad) x union select x->>'user_id' from jsonb_array_elements(lfg) x union select x->>'seller_id' from jsonb_array_elements(req) x
        union select x->>'buyer_id' from jsonb_array_elements(inq) x union select x->>'seller_id' from jsonb_array_elements(ofr) x union select x->>'buyer_id' from jsonb_array_elements(bpr) x
        union select x->>'courier_id' from jsonb_array_elements(ord) x)) t));
end $function$;
revoke all on function public.cu_boot(boolean) from public, anon;
grant execute on function public.cu_boot(boolean) to authenticated;
notify pgrst, 'reload schema';
