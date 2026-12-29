-- Zones à partir d'une image vue du dessus : l'image, son calage sur l'astre et les lacs trouvés dedans ; contour de 80 points au lieu de 14.
-- À lancer APRÈS sql/2026-12-29-zones-parcelles.sql (ne plus relancer celui-là ensuite). Peut être relancé sans risque. Parties des définitions en base le 29/12/2026.

alter table public.org_zones add column if not exists lakes jsonb not null default '[]';   -- contours des lacs, en mètres comme poly
alter table public.org_zones add column if not exists img text;                            -- la vue du dessus envoyée par le chef ou un officier
alter table public.org_zones add column if not exists cal jsonb;                           -- { x, y : centre de l'image en mètres, w : sa largeur en mètres, r : cap du haut de l'image, u, v : le repère posé dessus }

create or replace function cu_private.map_poly(p jsonb)
returns polygon language plpgsql immutable set search_path = public, cu_private as $$
declare s text; n int;
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) not between 3 and 80 then raise exception 'zone_shape'; end if;
  if exists (select 1 from jsonb_array_elements(p) e where jsonb_typeof(e) <> 'array' or jsonb_array_length(e) <> 2 or jsonb_typeof(e->0) <> 'number' or jsonb_typeof(e->1) <> 'number') then raise exception 'zone_shape'; end if;
  if exists (select 1 from jsonb_array_elements(p) e where abs((e->>0)::float8) > 10000 or abs((e->>1)::float8) > 10000) then raise exception 'zone_shape'; end if;
  select string_agg('(' || (e->>0)::float8 || ',' || (e->>1)::float8 || ')', ',' order by i) into s from jsonb_array_elements(p) with ordinality z(e, i);
  return ('(' || s || ')')::polygon;
end $$;

create or replace function public.org_zones()
returns jsonb language sql stable security definer set search_path = public, cu_private as $$
  select case when x.o is null then null else coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'w', z.world, 'la', z.lat, 'lo', z.lon, 'al', z.alt, 'n', z.name, 'poly', z.poly, 'size', z.size, 'lakes', z.lakes, 'img', z.img, 'cal', z.cal, 'at', z.created_at, 'uid', z.author_id,
      'by', coalesce(nullif(a.rsi_handle, ''), a.discord_username, '?'),
      'plots', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'n', p.name, 'poly', p.poly, 'c', p.color, 'ph', p.photos, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?')) order by p.created_at)
        from public.org_plots p left join public.profiles q on q.id = p.author_id where p.zone_id = z.id), '[]'::jsonb)) order by z.created_at desc)
    from public.org_zones z left join public.profiles a on a.id = z.author_id where z.org_id = x.o), '[]'::jsonb) end
  from (select cu_private.map_org() o) x
$$;

create or replace function public.org_zone_save(p_zone jsonb, p_id uuid default null)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); r uuid; n text; g polygon; s int; old public.org_zones; lk jsonb; im text; c jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if v_org is null or not cu_private.map_staff(v_org) then raise exception 'org_not_allowed'; end if;
  n := left(regexp_replace(trim(coalesce(p_zone->>'n', '')), '\s+', ' ', 'g'), 28); if char_length(n) < 3 then raise exception 'map_name'; end if;
  g := cu_private.map_poly(p_zone->'poly'); s := coalesce((p_zone->>'size')::int, 300); if s not in (100, 200, 300) then s := 300; end if;
  if p_id is not null then select * into old from public.org_zones where id = p_id and org_id = v_org for update; if old.id is null then raise exception 'org_not_allowed'; end if; end if;
  -- lacs, image et calage : ce qui n'est pas envoyé ne change pas
  lk := case when p_zone ? 'lakes' then p_zone->'lakes' else coalesce(old.lakes, '[]') end;
  if jsonb_typeof(lk) is distinct from 'array' or jsonb_array_length(lk) > 12 then raise exception 'zone_shape'; end if;
  perform cu_private.map_poly(e) from jsonb_array_elements(lk) e;
  im := case when p_zone ? 'img' then p_zone->>'img' else old.img end; c := case when im is null then null when p_zone ? 'cal' then p_zone->'cal' else old.cal end;
  if im is not null then
    if im is distinct from old.img and (im !~ '^https://hdstkdubotlmlndmuwnl\.supabase\.co/storage/v1/object/public/marketplace-photos/[0-9a-f-]{36}/places/[A-Za-z0-9_-]{4,60}\.(webp|jpg|png)$'
      or split_part(im, '/marketplace-photos/', 2) not like me::text || '/%') then raise exception 'map_photo'; end if;
    if jsonb_typeof(c) is distinct from 'object' or exists (select 1 from unnest(array['x', 'y', 'w', 'r', 'u', 'v']) k where jsonb_typeof(c->k) is distinct from 'number') then raise exception 'zone_shape'; end if;
    if (c->>'w')::float8 not between 50 and 40000 or abs((c->>'x')::float8) > 40000 or abs((c->>'y')::float8) > 40000 then raise exception 'zone_shape'; end if;
    c := jsonb_build_object('x', c->'x', 'y', c->'y', 'w', c->'w', 'r', c->'r', 'u', c->'u', 'v', c->'v');
  end if;
  if p_id is null then
    if (select count(*) from public.org_zones where org_id = v_org) >= 20 then raise exception 'zone_full'; end if;
    insert into public.org_zones (org_id, author_id, world, lat, lon, alt, name, poly, size, lakes, img, cal)
    values (v_org, me, p_zone->>'w', (p_zone->>'la')::float8, (p_zone->>'lo')::float8, (p_zone->>'al')::int, n, p_zone->'poly', s, lk, im, c) returning id into r;
  else
    if exists (select 1 from public.org_plots where zone_id = p_id and not (g @> cu_private.map_shrink(cu_private.map_poly(poly)))) then raise exception 'zone_plots'; end if;
    update public.org_zones set name = n, poly = p_zone->'poly', size = s, lakes = lk, img = im, cal = c, updated_at = now() where id = p_id returning id into r;
  end if;
  return r;
end $$;

notify pgrst, 'reload schema';
