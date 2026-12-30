-- La Map pour tous les joueurs : un lieu est soit partagé avec son organisation, soit perso.
--   perso   : org_id vide, vis = 'me'. Il suit le joueur, avec ou sans organisation, et personne d'autre ne le voit.
--   partagé : org_id rempli, vis = 'org'. Il reste à l'organisation.
-- Aucun lieu n'est supprimé. À lancer après la mise en ligne du site. Peut être relancé sans risque.
begin;

alter table public.org_places alter column org_id drop not null;
alter table public.org_zones  alter column org_id drop not null;
update public.org_zones z set org_id = null from public.org_places p where p.id = z.place_id and p.vis = 'me' and z.org_id is not null;
update public.org_places set org_id = null where vis = 'me' and org_id is not null;
alter table public.org_places drop constraint if exists org_places_scope;
alter table public.org_places add constraint org_places_scope check ((vis = 'me') = (org_id is null));
create index if not exists org_places_author on public.org_places (author_id);

-- ce lieu est-il à moi seul ?
create or replace function cu_private.map_mine(v_org uuid, v_author uuid)
returns boolean language sql stable security definer set search_path to 'public', 'cu_private' as $function$
  select v_org is null and v_author is not null and v_author = auth.uid()
$function$;
revoke all on function cu_private.map_mine(uuid, uuid) from public, anon, authenticated;

create or replace function public.org_places()
returns jsonb language sql stable security definer set search_path to 'public', 'cu_private' as $function$
  select case when auth.uid() is null then null else jsonb_build_object('now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'my', (select v.place_id from public.org_place_votes v where v.user_id = auth.uid()),
    'places', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'w', p.world, 'la', p.lat, 'lo', p.lon, 'al', p.alt, 'k', p.kind, 'n', p.name, 'note', coalesce(p.note, ''), 'a', p.details, 'c', p.camp, 'ph', p.photos, 'vis', p.vis,
        'at', p.created_at, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?'),
        'v', (select count(*) from public.org_place_votes v join public.org_members m on m.user_id = v.user_id and m.org_id = p.org_id where v.place_id = p.id)) order by p.created_at desc)
      from public.org_places p left join public.profiles q on q.id = p.author_id where p.org_id = x.o or cu_private.map_mine(p.org_id, p.author_id)), '[]'::jsonb)) end
  from (select cu_private.map_org() o) x
$function$;

create or replace function public.org_zones()
returns jsonb language sql stable security definer set search_path to 'public', 'cu_private' as $function$
  select case when auth.uid() is null then null else coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'pid', z.place_id, 'w', z.world, 'la', z.lat, 'lo', z.lon, 'al', z.alt, 'n', l.name, 'poly', z.poly, 'size', z.size, 'lakes', z.lakes, 'img', z.img, 'cal', z.cal, 'at', z.created_at, 'uid', z.author_id,
      'by', coalesce(nullif(a.rsi_handle, ''), a.discord_username, '?'),
      'plots', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'n', p.name, 'poly', p.poly, 'c', p.color, 'ph', p.photos, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?')) order by p.created_at)
        from public.org_plots p left join public.profiles q on q.id = p.author_id where p.zone_id = z.id), '[]'::jsonb)) order by z.created_at desc)
    from public.org_zones z join public.org_places l on l.id = z.place_id left join public.profiles a on a.id = z.author_id where l.org_id = x.o or cu_private.map_mine(l.org_id, l.author_id)), '[]'::jsonb) end
  from (select cu_private.map_org() o) x
$function$;

create or replace function public.org_place_save(p_place jsonb, p_id uuid default null::uuid)
returns uuid language plpgsql security definer set search_path to 'public', 'cu_private' as $function$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); old public.org_places; staff boolean; r uuid; ph text[]; n text; t text; w text; v text; d jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  staff := v_org is not null and cu_private.map_staff(v_org);
  if p_id is not null then
    select * into old from public.org_places where id = p_id and (org_id = v_org or cu_private.map_mine(org_id, author_id)) for update;
    if old.id is null or not (old.author_id is not distinct from me or (staff and old.vis = 'org')) then raise exception 'org_not_allowed'; end if;
  elsif (select count(*) from public.org_places where author_id = me and created_at > now() - interval '1 hour') >= 30 then raise exception 'map_slow'; end if;
  -- partagé seulement si le joueur le demande et a une organisation ; seul l'auteur change qui le voit
  v := case when p_place->>'vis' = 'me' or v_org is null then 'me' else 'org' end;
  if old.id is not null and old.author_id is distinct from me then v := old.vis; end if;
  if v = 'me' then v_org := null; end if;
  if old.id is null or old.vis <> v then
    if v = 'org' and (select count(*) from public.org_places where org_id = v_org) >= 300 then raise exception 'map_full'; end if;
    if v = 'me' and (select count(*) from public.org_places where author_id = me and org_id is null) >= 100 then raise exception 'map_mine_full'; end if;
  end if;
  n := left(regexp_replace(trim(coalesce(p_place->>'n', '')), '\s+', ' ', 'g'), 28); if char_length(n) < 3 then raise exception 'map_name'; end if;
  t := nullif(left(trim(coalesce(p_place->>'note', '')), 300), '');
  w := p_place->>'w'; d := case when jsonb_typeof(p_place->'a') = 'object' then p_place->'a' else '{}'::jsonb end;
  -- photos : seulement les nôtres, dans le dossier « places » d'un joueur ; une photo déjà en place le reste
  select coalesce(array_agg(u order by i), '{}') into ph from (select u, i from jsonb_array_elements_text(case when jsonb_typeof(p_place->'ph') = 'array' then p_place->'ph' else '[]'::jsonb end) with ordinality z(u, i) limit 5) q;
  if exists (select 1 from unnest(ph) u where u !~ '^https://hdstkdubotlmlndmuwnl\.supabase\.co/storage/v1/object/public/marketplace-photos/[0-9a-f-]{36}/places/[A-Za-z0-9_-]{4,60}\.(webp|jpg|png)$'
      or not (split_part(u, '/marketplace-photos/', 2) like me::text || '/%' or u = any (coalesce(old.photos, '{}')))) then raise exception 'map_photo'; end if;
  if old.id is null then
    insert into public.org_places (org_id, author_id, vis, world, lat, lon, alt, kind, name, note, details, camp, photos)
    values (v_org, me, v, w, (p_place->>'la')::float8, (p_place->>'lo')::float8, coalesce((p_place->>'al')::int, 0), p_place->>'k', n, t, d,
      case when p_place->>'k' = 'camp' and jsonb_typeof(p_place->'c') = 'array' then array(select x::smallint from jsonb_array_elements_text(p_place->'c') x) end, ph) returning id into r;
  else
    update public.org_places set org_id = v_org, vis = v, world = w, lat = (p_place->>'la')::float8, lon = (p_place->>'lo')::float8, alt = coalesce((p_place->>'al')::int, 0), kind = p_place->>'k', name = n, note = t, details = d,
      camp = case when p_place->>'k' = 'camp' and jsonb_typeof(p_place->'c') = 'array' then array(select x::smallint from jsonb_array_elements_text(p_place->'c') x) end, photos = ph, updated_at = now() where id = p_id returning id into r;
    update public.org_zones set org_id = v_org where place_id = p_id and org_id is distinct from v_org;
    if p_place->>'k' <> 'camp' or v = 'me' then delete from public.org_place_votes where place_id = p_id; end if;
  end if;
  return r;
end $function$;

create or replace function public.org_place_del(p_id uuid)
returns text language plpgsql security definer set search_path to 'public', 'cu_private' as $function$
declare v_org uuid := cu_private.map_org();
begin
  delete from public.org_places p where p.id = p_id and (cu_private.map_mine(p.org_id, p.author_id) or (p.org_id = v_org and (p.author_id = auth.uid() or cu_private.map_staff(v_org))));
  if not found then raise exception 'org_not_allowed'; end if;
  return 'ok';
end $function$;

create or replace function public.org_plot_del(p_id uuid)
returns text language plpgsql security definer set search_path to 'public', 'cu_private' as $function$
declare v_org uuid := cu_private.map_org();
begin
  delete from public.org_plots p using public.org_zones z, public.org_places l where p.id = p_id and z.id = p.zone_id and l.id = z.place_id
    and (cu_private.map_mine(l.org_id, l.author_id) or (l.org_id = v_org and (p.author_id = auth.uid() or cu_private.map_staff(v_org))));
  if not found then raise exception 'org_not_allowed'; end if;
  return 'ok';
end $function$;

create or replace function public.org_plot_save(p_zone uuid, p_plot jsonb)
returns uuid language plpgsql security definer set search_path to 'public', 'cu_private' as $function$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); z public.org_zones; old public.org_plots; g polygon; k polygon; n text; ph text[]; r uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into z from public.org_zones where id = p_zone and exists (select 1 from public.org_places l where l.id = place_id and (l.org_id = v_org or cu_private.map_mine(l.org_id, l.author_id))) for update;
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
end $function$;

commit;
