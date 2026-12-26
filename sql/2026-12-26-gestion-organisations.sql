-- =====================================================================
-- COURIERS UNITED · Gestion : thème et jobs réservés de chaque organisation (admins seulement)
-- 1) admin_orgs() donne aussi le thème et le nombre de jobs réservés.
-- 2) admin_org_jobs(organisation) : ses jobs et events réservés (60 au plus, en cours d'abord).
-- Lecture seule : ne change rien pour les joueurs. Ré-exécutable sans risque.
-- admin_orgs repris de sa définition en base au 26/12/2026.
-- =====================================================================
create or replace function public.admin_orgs()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'cu_private' as $function$
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'glyph', o.glyph, 'logo', o.logo_url, 'door', o.door, 'verified', o.verified, 'created_at', o.created_at,
      'theme', o.theme,
      'jobs', (select count(*) from public.jobs j where j.org_id = o.id),
      'jobs_open', (select count(*) from public.jobs j where j.org_id = o.id and j.status in ('open', 'full')),
      'discord', exists (select 1 from cu_private.org_discord d where d.org_id = o.id),
      'members', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), 'avatar', p.avatar_url, 'role', m.role)
                    order by case m.role when 'owner' then 0 when 'officer' then 1 else 2 end, m.joined_at), '[]'::jsonb)
                   from public.org_members m join public.profiles p on p.id = m.user_id where m.org_id = o.id)) order by o.created_at desc), '[]'::jsonb)
    from public.orgs o where o.deleted_at is null);
end $function$;

create or replace function public.admin_org_jobs(p_org uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', j.id, 'category', j.category, 'title', j.title, 'description', j.description, 'reward', j.reward, 'system', j.system, 'location', j.location,
      'status', j.status, 'slots', j.slots, 'taken', j.taken, 'starts_at', j.starts_at, 'created_at', j.created_at,
      'by', (select coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') from public.profiles p where p.id = j.poster_id),
      'crew', (select coalesce(jsonb_agg(coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') order by t.created_at), '[]'::jsonb)
                 from public.job_takers t join public.profiles p on p.id = t.taker_id where t.job_id = j.id and t.status in ('accepted', 'approved', 'submitted', 'validated')))
      order by j.live desc, j.created_at desc), '[]'::jsonb)
    from (select x.*, x.status in ('open', 'full') as live from public.jobs x where x.org_id = p_org order by x.status in ('open', 'full') desc, x.created_at desc limit 60) j);
end $function$;
revoke all on function public.admin_org_jobs(uuid) from public, anon;
grant execute on function public.admin_org_jobs(uuid) to authenticated;
