-- =====================================================================
-- COURIERS UNITED · Statistiques de l'overlay (console de gestion)
-- - chaque clic sur « Télécharger » est compté (un par joueur ou visiteur toutes les 10 min) ;
-- - l'overlay signale son lancement : on sait combien de joueurs l'utilisent vraiment ;
-- - admin_overlay_stats(jours) renvoie les chiffres à la console (admins seulement).
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create table if not exists public.overlay_downloads (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id uuid,
  fp text            -- empreinte anonyme du navigateur (pour ne pas compter 10 clics d'affilée)
);
alter table public.overlay_downloads enable row level security;   -- aucune lecture directe
create index if not exists overlay_downloads_at on public.overlay_downloads (at);

alter table public.profiles add column if not exists overlay_first_at timestamptz;
alter table public.profiles add column if not exists overlay_last_at timestamptz;

-- clic sur « Télécharger » (visiteur ou joueur connecté)
create or replace function public.overlay_download_hit(p_fp text default null)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); f text := left(coalesce(p_fp, ''), 64);
begin
  if exists (select 1 from public.overlay_downloads
              where at > now() - interval '10 minutes'
                and ((me is not null and user_id = me) or (me is null and f <> '' and fp = f))) then
    return;
  end if;
  insert into public.overlay_downloads (user_id, fp) values (me, nullif(f, ''));
end $$;
revoke all on function public.overlay_download_hit(text) from public;
grant execute on function public.overlay_download_hit(text) to anon, authenticated;

-- lancement de l'overlay (joueur connecté) : au plus une écriture par heure
create or replace function public.overlay_ping()
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return; end if;
  update public.profiles
     set overlay_first_at = coalesce(overlay_first_at, now()), overlay_last_at = now()
   where id = me and (overlay_last_at is null or overlay_last_at < now() - interval '1 hour');
end $$;
revoke all on function public.overlay_ping() from public, anon;
grant execute on function public.overlay_ping() to authenticated;

-- chiffres pour la console (admins)
create or replace function public.admin_overlay_stats(p_days int default 7)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 365)));
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role = 'admin') then raise exception 'not_allowed'; end if;
  return jsonb_build_object(
    'downloads',     (select count(*) from public.overlay_downloads),
    'downloads_new', (select count(*) from public.overlay_downloads where at >= since),
    'users',         (select count(*) from public.profiles where overlay_first_at is not null),
    'users_new',     (select count(*) from public.profiles where overlay_first_at >= since),
    'active',        (select count(*) from public.profiles where overlay_last_at >= since)
  );
end $$;
revoke all on function public.admin_overlay_stats(int) from public, anon;
grant execute on function public.admin_overlay_stats(int) to authenticated;
