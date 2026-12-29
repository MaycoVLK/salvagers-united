-- Un lieu de la map = son dessin (contour, lacs, vue du dessus, parcelles) ET ses caractéristiques (type, conditions, accès, ressources, photos du sol, votes).
-- Un seul parcours, ouvert à tous les membres. À lancer APRÈS sql/2026-12-29-zones-image.sql (ne plus relancer les anciens ensuite). Peut être relancé sans risque.
-- Parties des définitions en base le 29/12/2026. org_place_save, org_place_del, org_places et org_place_vote ne changent pas.

alter table public.org_zones add column if not exists place_id uuid references public.org_places(id) on delete cascade;   -- supprimer le lieu supprime son dessin et ses parcelles
-- les zones déjà tracées deviennent des lieux : type « camp », à compléter depuis « Modifier »
do $$
declare z record; r uuid;
begin
  for z in select * from public.org_zones where place_id is null loop
    insert into public.org_places (org_id, author_id, vis, world, lat, lon, alt, kind, name, created_at)
    values (z.org_id, z.author_id, 'org', z.world, z.lat, z.lon, coalesce(z.alt, 0), 'camp', z.name, z.created_at) returning id into r;
    update public.org_zones set place_id = r where id = z.id;
  end loop;
end $$;
alter table public.org_zones alter column place_id set not null;
create unique index if not exists org_zones_place on public.org_zones (place_id);

-- lire les dessins : ceux des lieux que j'ai le droit de voir
create or replace function public.org_zones()
returns jsonb language sql stable security definer set search_path = public, cu_private as $$
  select case when x.o is null then null else coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'pid', z.place_id, 'w', z.world, 'la', z.lat, 'lo', z.lon, 'al', z.alt, 'n', l.name, 'poly', z.poly, 'size', z.size, 'lakes', z.lakes, 'img', z.img, 'cal', z.cal, 'at', z.created_at, 'uid', z.author_id,
      'by', coalesce(nullif(a.rsi_handle, ''), a.discord_username, '?'),
      'plots', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'n', p.name, 'poly', p.poly, 'c', p.color, 'ph', p.photos, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?')) order by p.created_at)
        from public.org_plots p left join public.profiles q on q.id = p.author_id where p.zone_id = z.id), '[]'::jsonb)) order by z.created_at desc)
    from public.org_zones z join public.org_places l on l.id = z.place_id and (l.vis = 'org' or l.author_id = auth.uid()) left join public.profiles a on a.id = z.author_id where z.org_id = x.o), '[]'::jsonb) end
  from (select cu_private.map_org() o) x
$$;

-- le dessin d'un lieu : tout est revérifié ici. Ce qui n'est pas envoyé ne change pas ; le centre et l'astre ne bougent plus après la création.
create or replace function cu_private.zone_put(v_org uuid, v_place uuid, p_zone jsonb, v_name text)
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); g polygon; pj jsonb; s int; old public.org_zones; lk jsonb; im text; c jsonb;
begin
  select * into old from public.org_zones where place_id = v_place for update;
  pj := case when p_zone ? 'poly' then p_zone->'poly' else old.poly end; g := cu_private.map_poly(pj); s := coalesce((p_zone->>'size')::int, old.size, 300); if s not in (100, 200, 300) then s := 300; end if;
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
  if old.id is null then
    insert into public.org_zones (org_id, place_id, author_id, world, lat, lon, alt, name, poly, size, lakes, img, cal)
    values (v_org, v_place, me, p_zone->>'w', (p_zone->>'la')::float8, (p_zone->>'lo')::float8, (p_zone->>'al')::int, v_name, pj, s, lk, im, c);
  else
    if exists (select 1 from public.org_plots where zone_id = old.id and not (g @> cu_private.map_shrink(cu_private.map_poly(poly)))) then raise exception 'zone_plots'; end if;
    update public.org_zones set name = v_name, poly = pj, size = s, lakes = lk, img = im, cal = c, updated_at = now() where id = old.id;
  end if;
end $$;
revoke all on function cu_private.zone_put(uuid, uuid, jsonb, text) from public, anon, authenticated;

-- enregistrer un lieu et son dessin d'un seul coup : tout passe, ou rien. Les droits sont ceux du lieu (son auteur, le chef, les officiers).
create or replace function public.org_spot_save(p_place jsonb, p_zone jsonb, p_id uuid default null)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare r uuid; p public.org_places;
begin
  r := public.org_place_save(p_place, p_id);
  select * into p from public.org_places where id = r;
  perform cu_private.zone_put(p.org_id, r, case when jsonb_typeof(p_zone) = 'object' then p_zone else '{}'::jsonb end, p.name);
  return r;
end $$;
revoke all on function public.org_spot_save(jsonb, jsonb, uuid) from public, anon;
grant execute on function public.org_spot_save(jsonb, jsonb, uuid) to authenticated;

-- prendre une parcelle : seulement dans un lieu que j'ai le droit de voir
create or replace function public.org_plot_save(p_zone uuid, p_plot jsonb)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); z public.org_zones; old public.org_plots; g polygon; k polygon; n text; ph text[]; r uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if v_org is null then raise exception 'org_not_allowed'; end if;
  select * into z from public.org_zones where id = p_zone and org_id = v_org and exists (select 1 from public.org_places l where l.id = place_id and (l.vis = 'org' or l.author_id = me)) for update;    -- une parcelle à la fois : deux joueurs ne prennent pas la même place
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

-- remplacées par org_spot_save et org_place_del
drop function if exists public.org_zone_save(jsonb, uuid);
drop function if exists public.org_zone_del(uuid);

notify pgrst, 'reload schema';
