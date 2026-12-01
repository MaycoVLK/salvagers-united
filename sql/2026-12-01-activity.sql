-- =====================================================================
-- COURIERS UNITED · Activité de la semaine (page d'accueil + tableau des jobs vide)
-- Chiffres des 7 derniers jours + fil des dernières actions publiques.
-- Rien de privé : titres de jobs publics, pseudos publics ; les livraisons restent anonymes.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create or replace function public.public_activity()
returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare since timestamptz := now() - interval '7 days';
begin
  return jsonb_build_object(
    'week', jsonb_build_object(
      'missions',   (select count(*) from public.job_takers t join public.jobs j on j.id = t.job_id
                      where t.status = 'validated' and t.taker_id <> j.poster_id and coalesce(t.updated_at, t.created_at) >= since)
                  + (select count(*) from public.jobs where status = 'completed' and coalesce(updated_at, created_at) >= since),
      'done',       (select count(*) from public.jobs where status = 'completed' and coalesce(updated_at, created_at) >= since),
      'deliveries', (select count(*) from public.orders where status = 'delivered' and coalesce(updated_at, created_at) >= since),
      'members',    (select count(*) from auth.users where created_at >= since),
      'jobs',       (select count(*) from public.jobs where created_at >= since),
      'events',     (select count(*) from public.jobs where category = 'event' and status in ('open','full') and starts_at >= now())
    ),
    'feed', coalesce((select jsonb_agg(x order by x.at desc) from (
      (select 'job_new' as k, j.category as c, j.title as t, coalesce(nullif(p.rsi_handle, ''), p.discord_username) as n, j.created_at as at
         from public.jobs j left join public.profiles p on p.id = j.poster_id
        where j.created_at >= since and j.status <> 'cancelled' order by j.created_at desc limit 6)
      union all
      (select 'job_done', j.category, j.title, coalesce(nullif(p.rsi_handle, ''), p.discord_username), coalesce(j.updated_at, j.created_at)
         from public.jobs j left join public.profiles p on p.id = j.poster_id
        where j.status = 'completed' and coalesce(j.updated_at, j.created_at) >= since order by coalesce(j.updated_at, j.created_at) desc limit 6)
      union all
      (select 'delivery', null, null, null, coalesce(o.updated_at, o.created_at)
         from public.orders o where o.status = 'delivered' and coalesce(o.updated_at, o.created_at) >= since order by coalesce(o.updated_at, o.created_at) desc limit 4)
      union all
      (select 'member', null, null, coalesce(nullif(p.rsi_handle, ''), p.discord_username), u.created_at
         from public.profiles p join auth.users u on u.id = p.id where u.created_at >= since order by u.created_at desc limit 4)
    ) x), '[]'::jsonb)
  );
end $$;
grant execute on function public.public_activity() to anon, authenticated;
