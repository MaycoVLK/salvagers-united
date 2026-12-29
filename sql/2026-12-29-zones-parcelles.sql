-- Zones et parcelles sur la Map d'une organisation : le chef et les officiers tracent une zone, chaque membre y prend une parcelle.
-- À lancer APRÈS sql/2026-12-29-lieux-organisation.sql. Peut être relancé sans risque. Ne modifie aucune fonction existante.
-- Les contours sont en mètres autour du centre de la zone : [[x vers l'est, y vers le nord], …], de 3 à 14 points.

create table if not exists public.org_zones (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.orgs(id) on delete cascade,
  author_id  uuid references public.profiles(id) on delete set null,
  world      text not null check (world ~ '^[a-z0-9]{2,20}$'),
  lat        double precision not null check (lat between -90 and 90),
  lon        double precision not null check (lon between -180 and 180),
  alt        integer check (alt between -20000 and 5000000),               -- vide : tracée en vol, altitude du sol inconnue
  name       text not null check (char_length(name) between 3 and 28),
  poly       jsonb not null check (jsonb_typeof(poly) = 'array'),
  size       smallint not null default 300 check (size in (100, 200, 300)),   -- côté du carré de départ d'une parcelle
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists org_zones_org on public.org_zones (org_id, created_at desc);
create table if not exists public.org_plots (
  id         uuid primary key default gen_random_uuid(),
  zone_id    uuid not null references public.org_zones(id) on delete cascade,
  author_id  uuid references public.profiles(id) on delete set null,
  name       text not null check (char_length(name) between 3 and 28),
  poly       jsonb not null check (jsonb_typeof(poly) = 'array'),
  color      smallint not null default 0 check (color between 0 and 7),
  photos     text[] not null default '{}' check (cardinality(photos) <= 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (zone_id, author_id)                                              -- une parcelle par joueur et par zone
);
-- tables fermées : tout passe par les fonctions
alter table public.org_zones enable row level security;
alter table public.org_plots enable row level security;
revoke all on public.org_zones, public.org_plots from public, anon, authenticated;

-- un contour reçu du site → un polygone vérifié
create or replace function cu_private.map_poly(p jsonb)
returns polygon language plpgsql immutable set search_path = public, cu_private as $$
declare s text; n int;
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) not between 3 and 14 then raise exception 'zone_shape'; end if;
  if exists (select 1 from jsonb_array_elements(p) e where jsonb_typeof(e) <> 'array' or jsonb_array_length(e) <> 2 or jsonb_typeof(e->0) <> 'number' or jsonb_typeof(e->1) <> 'number') then raise exception 'zone_shape'; end if;
  if exists (select 1 from jsonb_array_elements(p) e where abs((e->>0)::float8) > 10000 or abs((e->>1)::float8) > 10000) then raise exception 'zone_shape'; end if;
  select string_agg('(' || (e->>0)::float8 || ',' || (e->>1)::float8 || ')', ',' order by i) into s from jsonb_array_elements(p) with ordinality z(e, i);
  return ('(' || s || ')')::polygon;
end $$;
-- le même, rétréci de 3 % : deux parcelles qui se touchent bord à bord ne se chevauchent pas
create or replace function cu_private.map_shrink(g polygon)
returns polygon language sql immutable set search_path = public, cu_private as $$
  select polygon((path(g) - point(g)) * point(0.97, 0) + point(g))
$$;
create or replace function cu_private.map_staff(v_org uuid)
returns boolean language sql stable security definer set search_path = public, cu_private as $$
  select exists (select 1 from public.org_members where user_id = auth.uid() and org_id = v_org and role in ('owner', 'officer'))
$$;
revoke all on function cu_private.map_poly(jsonb), cu_private.map_shrink(polygon), cu_private.map_staff(uuid) from public, anon, authenticated;

-- lire : null si la map n'est pas ouverte à mon organisation
create or replace function public.org_zones()
returns jsonb language sql stable security definer set search_path = public, cu_private as $$
  select case when x.o is null then null else coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'w', z.world, 'la', z.lat, 'lo', z.lon, 'al', z.alt, 'n', z.name, 'poly', z.poly, 'size', z.size, 'at', z.created_at, 'uid', z.author_id,
      'by', coalesce(nullif(a.rsi_handle, ''), a.discord_username, '?'),
      'plots', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'n', p.name, 'poly', p.poly, 'c', p.color, 'ph', p.photos, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?')) order by p.created_at)
        from public.org_plots p left join public.profiles q on q.id = p.author_id where p.zone_id = z.id), '[]'::jsonb)) order by z.created_at desc)
    from public.org_zones z left join public.profiles a on a.id = z.author_id where z.org_id = x.o), '[]'::jsonb) end
  from (select cu_private.map_org() o) x
$$;

-- tracer ou modifier une zone : chef et officiers. Le centre et l'astre ne changent plus après la création.
create or replace function public.org_zone_save(p_zone jsonb, p_id uuid default null)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); r uuid; n text; g polygon; s int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if v_org is null or not cu_private.map_staff(v_org) then raise exception 'org_not_allowed'; end if;
  n := left(regexp_replace(trim(coalesce(p_zone->>'n', '')), '\s+', ' ', 'g'), 28); if char_length(n) < 3 then raise exception 'map_name'; end if;
  g := cu_private.map_poly(p_zone->'poly'); s := coalesce((p_zone->>'size')::int, 300); if s not in (100, 200, 300) then s := 300; end if;
  if p_id is null then
    if (select count(*) from public.org_zones where org_id = v_org) >= 20 then raise exception 'zone_full'; end if;
    insert into public.org_zones (org_id, author_id, world, lat, lon, alt, name, poly, size)
    values (v_org, me, p_zone->>'w', (p_zone->>'la')::float8, (p_zone->>'lo')::float8, (p_zone->>'al')::int, n, p_zone->'poly', s) returning id into r;
  else
    perform 1 from public.org_zones where id = p_id and org_id = v_org for update; if not found then raise exception 'org_not_allowed'; end if;
    if exists (select 1 from public.org_plots where zone_id = p_id and not (g @> cu_private.map_shrink(cu_private.map_poly(poly)))) then raise exception 'zone_plots'; end if;
    update public.org_zones set name = n, poly = p_zone->'poly', size = s, updated_at = now() where id = p_id returning id into r;
  end if;
  return r;
end $$;

create or replace function public.org_zone_del(p_id uuid)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare v_org uuid := cu_private.map_org();
begin
  if v_org is null or not cu_private.map_staff(v_org) then raise exception 'org_not_allowed'; end if;
  delete from public.org_zones where id = p_id and org_id = v_org; if not found then raise exception 'org_not_allowed'; end if;
  return 'ok';
end $$;

-- prendre ou redessiner sa parcelle : dans la zone, sans en toucher une autre, pas plus grande que le carré de départ
create or replace function public.org_plot_save(p_zone uuid, p_plot jsonb)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); z public.org_zones; old public.org_plots; g polygon; k polygon; n text; ph text[]; r uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if v_org is null then raise exception 'org_not_allowed'; end if;
  select * into z from public.org_zones where id = p_zone and org_id = v_org for update;    -- une parcelle à la fois : deux joueurs ne prennent pas la même place
  if z.id is null then raise exception 'org_not_allowed'; end if;
  select * into old from public.org_plots where zone_id = z.id and author_id = me;
  n := left(regexp_replace(trim(coalesce(p_plot->>'n', '')), '\s+', ' ', 'g'), 28); if char_length(n) < 3 then raise exception 'map_name'; end if;
  g := cu_private.map_poly(p_plot->'poly'); k := cu_private.map_shrink(g);
  if area(path(g)) > z.size::int * z.size * 1.02 then raise exception 'plot_big'; end if;
  if not (cu_private.map_poly(z.poly) @> k) then raise exception 'plot_out'; end if;
  if exists (select 1 from public.org_plots p where p.zone_id = z.id and p.author_id is distinct from me and cu_private.map_poly(p.poly) && k) then raise exception 'plot_over'; end if;
  select coalesce(array_agg(u order by i), '{}') into ph from (select u, i from jsonb_array_elements_text(case when jsonb_typeof(p_plot->'ph') = 'array' then p_plot->'ph' else '[]'::jsonb end) with ordinality q(u, i) limit 3) q;
  if exists (select 1 from unnest(ph) u where u !~ '^https://hdstkdubotlmlndmuwnl\.supabase\.co/storage/v1/object/public/marketplace-photos/[0-9a-f-]{36}/places/[A-Za-z0-9_-]{4,60}\.(webp|jpg|png)$'
      or split_part(u, '/marketplace-photos/', 2) not like me::text || '/%') then raise exception 'map_photo'; end if;
  if old.id is null then
    insert into public.org_plots (zone_id, author_id, name, poly, photos, color)
    values (z.id, me, n, p_plot->'poly', ph, coalesce((select c from generate_series(0, 7) c where not exists (select 1 from public.org_plots where zone_id = z.id and color = c) order by c limit 1), (select count(*) % 8 from public.org_plots where zone_id = z.id)::int)) returning id into r;
  else update public.org_plots set name = n, poly = p_plot->'poly', photos = ph, updated_at = now() where id = old.id returning id into r; end if;
  return r;
end $$;

-- libérer une parcelle : la sienne, ou n'importe laquelle pour le chef et les officiers
create or replace function public.org_plot_del(p_id uuid)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare v_org uuid := cu_private.map_org();
begin
  delete from public.org_plots p using public.org_zones z where p.id = p_id and z.id = p.zone_id and z.org_id = v_org and (p.author_id = auth.uid() or cu_private.map_staff(v_org));
  if not found then raise exception 'org_not_allowed'; end if;
  return 'ok';
end $$;

revoke all on function public.org_zones(), public.org_zone_save(jsonb, uuid), public.org_zone_del(uuid), public.org_plot_save(uuid, jsonb), public.org_plot_del(uuid) from public, anon;
grant execute on function public.org_zones(), public.org_zone_save(jsonb, uuid), public.org_zone_del(uuid), public.org_plot_save(uuid, jsonb), public.org_plot_del(uuid) to authenticated;

notify pgrst, 'reload schema';
