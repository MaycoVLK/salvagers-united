-- Cadres animés : qui a débloqué quoi. Sert à la rareté (« 3 joueurs sur 113 l'ont ») et au moment où on gagne un cadre.
-- Ne renvoie que des nombres sur les autres joueurs, et mes propres compteurs. Les règles de chaque cadre restent dans le site (SHOP_FRAMES) :
-- un nouveau cadre basé sur un succès, des ventes, des votes ou des missions n'a donc besoin d'aucun SQL. Peut être relancé sans risque.
create or replace function public.frame_base()
returns jsonb language sql stable security definer set search_path = public as $$
  with sales as (   -- mêmes ventes que la page du shop (fetchSellerShopStats)
    select uid, count(*)::int n from (
      select seller_id uid from public.orders where order_type = 'marketplace' and status = 'delivered' and seller_id is not null
      union all select seller_id from public.marketplace_inquiries where status = 'completed' and order_id is null and seller_id is not null) q group by uid
  ), ups as (select seller_id uid, count(*)::int n from public.shop_upvotes group by 1
  ), jobs as (   -- mêmes missions que job_stats : réussies chez un autre, ou organisées et terminées
    select uid, count(*)::int n from (
      select t.taker_id uid from public.job_takers t join public.jobs j on j.id = t.job_id where t.status = 'validated' and j.poster_id <> t.taker_id
      union all select poster_id from public.jobs where status = 'completed') q group by uid
  ), ach as (
    select 'ach' k, seller_id uid, key from public.seller_achievements union all select 'cach', courier_id, key from public.courier_achievements
    union all select 'jach', user_id, key from public.job_achievements union all select 'each', user_id, key from public.explorer_achievements
  ), cnt as (select k, key, count(distinct uid)::int n from ach group by 1, 2
    union all select 'both', key, count(distinct uid)::int from ach where k in ('ach', 'cach') group by 2
    union all select 'crank', 'junior', count(distinct uid)::int from ach where k = 'cach' and key in ('five_deliveries', 'veteran'))
  select jsonb_build_object(
    'total', (select count(*) from public.profiles),
    -- combien de joueurs à n ventes, n votes, n missions : le site en déduit « au moins 5 », « au moins 15 »…
    'sales', (select coalesce(jsonb_object_agg(n, c), '{}') from (select n, count(*) c from sales group by n) x),
    'ups',   (select coalesce(jsonb_object_agg(n, c), '{}') from (select n, count(*) c from ups group by n) x),
    'jobs',  (select coalesce(jsonb_object_agg(n, c), '{}') from (select n, count(*) c from jobs group by n) x),
    'keys',  (select coalesce(jsonb_object_agg(k, o), '{}') from (select k, jsonb_object_agg(key, n) o from cnt group by k) x),
    'me', case when auth.uid() is null then null else jsonb_build_object(
      'sales', coalesce((select n from sales where uid = auth.uid()), 0), 'ups', coalesce((select n from ups where uid = auth.uid()), 0), 'jobs', coalesce((select n from jobs where uid = auth.uid()), 0),
      'keys', (select coalesce(jsonb_object_agg(k, l), '{}') from (select k, jsonb_agg(key) l from ach where uid = auth.uid() group by k) x)) end)
$$;
revoke all on function public.frame_base() from public;
grant execute on function public.frame_base() to anon, authenticated;
notify pgrst, 'reload schema';
