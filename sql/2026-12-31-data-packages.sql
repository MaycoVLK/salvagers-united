-- COURIERS UNITED · Data packages : vendre des lieux de sa Map sur le Market (31/12/2026)
-- À lancer AVANT ou juste après la fusion. Peut être relancé sans risque.
--
-- Ce que tout le monde voit : le nom, le prix, les astres, les types de lieux, les biomes et les ressources (marketplace_listings.pack).
-- Ce que personne ne voit : les coordonnées, les noms des lieux, les notes et les photos. Elles sont dans data_packs, une table fermée.
-- Elles n'en sortent que par pack_deliver(), que seul le vendeur peut appeler, pour une demande qu'il a acceptée.

alter table public.marketplace_listings add column if not exists pack jsonb;
alter table public.org_places add column if not exists src uuid, add column if not exists src_place uuid, add column if not exists src_by uuid references public.profiles(id) on delete set null, add column if not exists packed boolean not null default false;
comment on column public.org_places.src is 'data package acheté (identifiant de l''annonce)';
comment on column public.org_places.packed is 'mis en vente au moins une fois : ses photos ne sont plus jamais effacées du stockage';

create table if not exists public.data_packs (
  listing_id uuid primary key references public.marketplace_listings(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  spots jsonb not null check (jsonb_typeof(spots) = 'array' and jsonb_array_length(spots) between 1 and 20),
  updated_at timestamptz not null default now()
);
create table if not exists public.pack_grants (
  inquiry_id uuid primary key references public.marketplace_inquiries(id) on delete cascade,
  listing_id uuid,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid references public.profiles(id) on delete set null,
  name text not null,
  places uuid[] not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists pack_grants_buyer on public.pack_grants (buyer_id);
create index if not exists pack_grants_seller on public.pack_grants (seller_id);
create index if not exists data_packs_seller on public.data_packs (seller_id);
create index if not exists org_places_src_by on public.org_places (src_by) where src_by is not null;
alter table public.data_packs enable row level security;
alter table public.pack_grants enable row level security;
revoke all on public.data_packs, public.pack_grants from public, anon, authenticated;

-- la colonne « pack » ne s'écrit que par pack_save() : un joueur ne peut pas annoncer des ressources que ses lieux n'ont pas
create or replace function cu_private.pack_guard() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then new.pack := null; else new.pack := old.pack; end if;
  end if;
  return new;
end $$;
revoke all on function cu_private.pack_guard() from public, anon, authenticated;   -- un déclencheur n'a pas besoin de droit d'exécution
drop trigger if exists cu_pack_guard on public.marketplace_listings;
create trigger cu_pack_guard before insert or update on public.marketplace_listings for each row execute function cu_private.pack_guard();

-- la fiche publique, tirée des lieux eux-mêmes. Rien qui permette de les retrouver.
create or replace function cu_private.pack_info(s jsonb) returns jsonb language sql immutable set search_path to 'public' as $$
  select jsonb_build_object(
    'n', jsonb_array_length(s),
    'w', (select jsonb_agg(distinct x->>'w') from jsonb_array_elements(s) x),
    'k', (select jsonb_object_agg(k, n) from (select x->>'k' k, count(*) n from jsonb_array_elements(s) x group by 1) q),
    'biome', (select coalesce(jsonb_agg(distinct x->'a'->>'biome'), '[]') from jsonb_array_elements(s) x where coalesce(x->'a'->>'biome', '') ~ '^[a-z]{2,12}$'),
    'loot', (select coalesce(jsonb_agg(distinct l), '[]') from jsonb_array_elements(s) x, jsonb_array_elements_text(case when jsonb_typeof(x->'a'->'loot') = 'array' then x->'a'->'loot' else '[]' end) l where l ~ '^[a-z]{2,12}$'),
    'what', (select coalesce(jsonb_agg(l order by l), '[]') from (select distinct left(trim(l), 30) l from jsonb_array_elements(s) x, jsonb_array_elements_text(case when jsonb_typeof(x->'a'->'what') = 'array' then x->'a'->'what' else '[]' end) l where char_length(trim(l)) > 1 order by 1 limit 24) q),
    'water', exists (select 1 from jsonb_array_elements(s) x where x->'a'->>'water' in ('yes', 'near')),
    'plans', (select count(*) from jsonb_array_elements(s) x where jsonb_typeof(x->'z') = 'object'),
    'ph', (select count(*) from jsonb_array_elements(s) x where jsonb_array_length(x->'ph') > 0))
$$;
revoke all on function cu_private.pack_info(jsonb) from public, anon, authenticated;

-- mettre en vente, ou modifier. p = { name, price, desc, places:[identifiants de mes lieux] }
create or replace function public.pack_save(p jsonb, p_id uuid default null) returns uuid language plpgsql security definer set search_path to 'public', 'cu_private' as $$
declare me uuid := auth.uid(); n text; pr numeric; t text; ids uuid[]; old jsonb := '[]'; s jsonb; r uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  n := left(regexp_replace(trim(coalesce(p->>'name', '')), '\s+', ' ', 'g'), 60); if char_length(n) < 3 then raise exception 'pack_name'; end if;
  if coalesce(p->>'price', '') !~ '^\d{1,10}$' then raise exception 'pack_price'; end if; pr := (p->>'price')::numeric; if pr < 1 then raise exception 'pack_price'; end if;
  t := nullif(left(trim(coalesce(p->>'desc', '')), 1000), '');
  if jsonb_typeof(p->'places') is distinct from 'array' then raise exception 'pack_places'; end if;
  select array_agg(distinct x::uuid) into ids from jsonb_array_elements_text(p->'places') x; if coalesce(cardinality(ids), 0) not between 1 and 20 then raise exception 'pack_places'; end if;
  if p_id is not null then
    select d.spots into old from public.data_packs d join public.marketplace_listings l on l.id = d.listing_id where d.listing_id = p_id and l.seller_id = me and not l.is_deleted for update of d;
    if not found then raise exception 'pack_gone'; end if;
  elsif (select count(*) from public.data_packs d join public.marketplace_listings l on l.id = d.listing_id where l.seller_id = me and not l.is_deleted) >= 20 then raise exception 'pack_many';
  elsif (select count(*) from public.marketplace_listings where seller_id = me and pack is not null and created_at > now() - interval '1 hour') >= 10 then raise exception 'pack_slow'; end if;
  -- mes lieux à moi, jamais un lieu acheté ; un lieu supprimé depuis reste celui du pack
  select jsonb_agg(coalesce(live.j, o.j) order by i.k) into s
  from unnest(ids) with ordinality i(id, k)
  left join lateral (select jsonb_build_object('id', q.id, 'w', q.world, 'la', q.lat, 'lo', q.lon, 'al', q.alt, 'k', q.kind, 'n', q.name, 'note', q.note, 'a', q.details, 'c', q.camp, 'ph', q.photos,
      'z', (select jsonb_build_object('w', z.world, 'la', z.lat, 'lo', z.lon, 'al', z.alt, 'poly', z.poly, 'size', z.size, 'lakes', z.lakes, 'img', z.img, 'cal', z.cal) from public.org_zones z where z.place_id = q.id limit 1)) j
    from public.org_places q where q.id = i.id and q.author_id = me and q.src_place is null) live on true
  left join lateral (select x j from jsonb_array_elements(old) x where x->>'id' = i.id::text) o on true
  where live.j is not null or o.j is not null;
  if s is null or jsonb_array_length(s) <> cardinality(ids) then raise exception 'pack_places'; end if;
  if p_id is null then
    insert into public.marketplace_listings (seller_id, item_name, price, quantity, description, is_stock, pack) values (me, n, pr, 1, t, false, cu_private.pack_info(s)) returning id into r;
    insert into public.data_packs (listing_id, seller_id, spots) values (r, me, s);
  else
    r := p_id; update public.marketplace_listings set item_name = n, price = pr, description = t, pack = cu_private.pack_info(s) where id = r;
    update public.data_packs set spots = s, updated_at = now() where listing_id = r;
  end if;
  update public.org_places set packed = true where id = any(ids) and author_id = me and not packed;
  return r;
end $$;

-- ce que contient mon propre pack, pour le modifier
create or replace function public.pack_mine(p_id uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_agg(jsonb_build_object('id', x->>'id', 'n', x->>'n', 'w', x->>'w', 'k', x->>'k', 'a', x->'a')) from public.data_packs d, jsonb_array_elements(d.spots) x where d.listing_id = p_id and d.seller_id = auth.uid()
$$;

-- la vente est validée : les lieux partent sur la Map de l'acheteur, pour lui seul. Seul le vendeur peut le faire.
create or replace function public.pack_deliver(p_inquiry uuid) returns integer language plpgsql security definer set search_path to 'public', 'cu_private' as $$
declare me uuid := auth.uid(); i public.marketplace_inquiries; l public.marketplace_listings; s jsonb; x jsonb; r uuid; got uuid[] := '{}';
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into i from public.marketplace_inquiries where id = p_inquiry for update; if not found then raise exception 'inquiry_not_found'; end if;
  if i.seller_id is distinct from me or i.buyer_id = me then raise exception 'pack_seller_only'; end if;
  if exists (select 1 from public.pack_grants where inquiry_id = i.id) then return 0; end if;   -- déjà livré
  if i.status <> 'accepted' then raise exception 'inquiry_not_accepted'; end if;
  select * into l from public.marketplace_listings where id = i.listing_id; if l.id is null or l.pack is null or l.seller_id is distinct from me then raise exception 'pack_gone'; end if;
  select spots into s from public.data_packs where listing_id = l.id and seller_id = me; if s is null then raise exception 'pack_gone'; end if;
  for x in select e from jsonb_array_elements(s) with ordinality z(e, k) order by k loop
    select id into r from public.org_places where author_id = i.buyer_id and src_place = (x->>'id')::uuid limit 1;   -- déjà acheté dans un autre pack
    if r is null then
      insert into public.org_places (org_id, author_id, vis, world, lat, lon, alt, kind, name, note, details, camp, photos, src, src_place, src_by)
      values (null, i.buyer_id, 'me', x->>'w', (x->>'la')::float8, (x->>'lo')::float8, (x->>'al')::int, x->>'k', x->>'n', x->>'note', x->'a',
        case when jsonb_typeof(x->'c') = 'array' then array(select c::smallint from jsonb_array_elements_text(x->'c') c) end, array(select jsonb_array_elements_text(x->'ph')), l.id, (x->>'id')::uuid, me) returning id into r;
      if jsonb_typeof(x->'z') = 'object' then
        insert into public.org_zones (org_id, place_id, author_id, world, lat, lon, alt, name, poly, size, lakes, img, cal)
        values (null, r, i.buyer_id, x->'z'->>'w', (x->'z'->>'la')::float8, (x->'z'->>'lo')::float8, (x->'z'->>'al')::int, x->>'n', x->'z'->'poly', (x->'z'->>'size')::smallint, x->'z'->'lakes', x->'z'->>'img', nullif(x->'z'->'cal', 'null'));
      end if;
    end if;
    got := got || r; r := null;
  end loop;
  update public.marketplace_inquiries set status = 'completed', snap_item_name = l.item_name, snap_price = coalesce(i.offer_price, l.price), snap_qty = 1, updated_at = now() where id = i.id;
  insert into public.pack_grants (inquiry_id, listing_id, buyer_id, seller_id, name, places) values (i.id, l.id, i.buyer_id, me, l.item_name, got);
  insert into public.notifications (user_id, category, ref_id) values (i.buyer_id, 'data_pack', i.id);
  return cardinality(got);
end $$;

-- mes achats : ceux que je n'ai pas encore vus arriver, et les annonces que j'ai déjà. p_seen : j'ai vu celui-là
create or replace function public.pack_inbox(p_seen uuid default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return null; end if;
  if p_seen is not null then update public.pack_grants set seen_at = now() where inquiry_id = p_seen and buyer_id = auth.uid() and seen_at is null; end if;
  return jsonb_build_object(
    'new', (select coalesce(jsonb_agg(jsonb_build_object('id', g.inquiry_id, 'n', g.name, 'p', g.places, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?')) order by g.created_at), '[]') from public.pack_grants g left join public.profiles q on q.id = g.seller_id where g.buyer_id = auth.uid() and g.seen_at is null),
    'own', (select coalesce(jsonb_agg(distinct g.listing_id), '[]') from public.pack_grants g where g.buyer_id = auth.uid() and g.listing_id is not null));
end $$;
revoke all on function public.pack_save(jsonb, uuid), public.pack_mine(uuid), public.pack_deliver(uuid), public.pack_inbox(uuid) from public, anon;
grant execute on function public.pack_save(jsonb, uuid), public.pack_mine(uuid), public.pack_deliver(uuid), public.pack_inbox(uuid) to authenticated;

-- ---------- fonctions existantes, reprises de leur version en base ----------
CREATE OR REPLACE FUNCTION cu_private.explorer_eval(p_user uuid)
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'cu_private'
AS $function$
declare s record; got text[] := '{}'; k text; newk text[] := '{}';
begin
  if p_user is null then return newk; end if;
  with mine as (
    select p.*, z.img, z.id as zid,
      case when p.world in ('nyxi', 'delamar') then 'Nyx'
           when p.world in ('pyroi', 'monox', 'bloom', 'pyroiv', 'pyrov', 'ignis', 'vatra', 'adir', 'fairo', 'fuego', 'vuur', 'terminus') then 'Pyro' else 'Stanton' end as sys
    from public.org_places p left join public.org_zones z on z.place_id = p.id where p.author_id = p_user and p.src_place is null   -- un lieu acheté n'a pas été trouvé par le joueur
  )
  select count(*) as n,
    count(distinct (world, round(lat::numeric, 1), round(lon::numeric, 1)))                    as spots,
    count(*) filter (where kind = 'camp')                                                      as camp,
    count(*) filter (where kind = 'cave')                                                      as cave,
    count(*) filter (where kind = 'wreck')                                                     as wreck,
    count(*) filter (where zid is not null and img is null and cardinality(photos) = 0)        as lazy,
    count(*) filter (where cardinality(photos) >= 5)                                           as five,
    count(*) filter (where details ?& array['air', 'temp', 'sky', 'risk', 'ground', 'ship', 'car', 'cover', 'loot', 'water', 'near']) as detailed,
    count(*) filter (where details->>'air' = 'tox')                                            as tox,
    count(*) filter (where abs(lat) >= 75)                                                     as pole,
    count(distinct world)                                                                      as worlds,
    count(distinct sys)                                                                        as systems,
    (select count(*) from public.org_plots o where o.author_id = p_user)                       as plots,
    (select coalesce(max(c), 0) from (select count(*) c from public.org_plots o join mine m on m.zid = o.zone_id where o.author_id is distinct from p_user group by o.zone_id) q) as town
  into s from mine;

  if s.n >= 1        then got := got || 'e_first'::text; end if;
  if s.camp >= 1     then got := got || 'e_camp'::text; end if;
  if s.lazy >= 1     then got := got || 'e_lazy'::text; end if;
  if s.five >= 1     then got := got || 'e_photo'::text; end if;
  if s.detailed >= 1 then got := got || 'e_full'::text; end if;
  if s.spots >= 10   then got := got || 'e_ten'::text; end if;
  if s.worlds >= 5   then got := got || 'e_worlds'::text; end if;
  if s.systems >= 3  then got := got || 'e_suns'::text; end if;
  if s.cave >= 3     then got := got || 'e_cave'::text; end if;
  if s.wreck >= 1    then got := got || 'e_wreck'::text; end if;
  if s.pole >= 1     then got := got || 'e_pole'::text; end if;
  if s.tox >= 1      then got := got || 'e_tox'::text; end if;
  if s.plots >= 1    then got := got || 'e_home'::text; end if;
  if s.town >= 3     then got := got || 'e_town'::text; end if;

  foreach k in array got loop
    insert into public.explorer_achievements (user_id, key) values (p_user, k) on conflict do nothing;
    if found then newk := newk || k; end if;
  end loop;
  return newk;
end $function$;

CREATE OR REPLACE FUNCTION public.explorer_stats(p_user uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(distinct (world, round(lat::numeric, 1), round(lon::numeric, 1)))::int from public.org_places where author_id = p_user and src_place is null
$function$;

CREATE OR REPLACE FUNCTION public.org_place_save(p_place jsonb, p_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'cu_private'
AS $function$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); old public.org_places; staff boolean; r uuid; ph text[]; n text; t text; w text; v text; d jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  staff := v_org is not null and cu_private.map_staff(v_org);
  if p_id is not null then
    select * into old from public.org_places where id = p_id and (org_id = v_org or cu_private.map_mine(org_id, author_id)) for update;
    if old.id is null or not (old.author_id is not distinct from me or (staff and old.vis = 'org')) then raise exception 'org_not_allowed'; end if;
  elsif (select count(*) from public.org_places where author_id = me and src_place is null and created_at > now() - interval '1 hour') >= 30 then raise exception 'map_slow'; end if;
  -- partagé seulement si le joueur le demande et a une organisation ; seul l'auteur change qui le voit
  v := case when p_place->>'vis' = 'me' or v_org is null then 'me' else 'org' end;
  if old.id is not null and old.author_id is distinct from me then v := old.vis; end if;
  if v = 'me' then v_org := null; end if;
  if old.id is null or old.vis <> v then
    if v = 'org' and (select count(*) from public.org_places where org_id = v_org) >= 300 then raise exception 'map_full'; end if;
    if v = 'me' and (select count(*) from public.org_places where author_id = me and org_id is null and src_place is null) >= 100 then raise exception 'map_mine_full'; end if;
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

CREATE OR REPLACE FUNCTION public.org_places()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'cu_private'
AS $function$
  select case when auth.uid() is null then null else jsonb_build_object('now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'my', (select v.place_id from public.org_place_votes v where v.user_id = auth.uid()),
    'places', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'w', p.world, 'la', p.lat, 'lo', p.lon, 'al', p.alt, 'k', p.kind, 'n', p.name, 'note', coalesce(p.note, ''), 'a', p.details, 'c', p.camp, 'ph', p.photos, 'vis', p.vis,
        'at', p.created_at, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?'),
        'src', p.src, 'sby', case when p.src_place is not null then (select coalesce(nullif(s.rsi_handle, ''), s.discord_username, '?') from public.profiles s where s.id = p.src_by) end, 'pk', p.packed,
        'v', (select count(*) from public.org_place_votes v join public.org_members m on m.user_id = v.user_id and m.org_id = p.org_id where v.place_id = p.id)) order by p.created_at desc)
      from public.org_places p left join public.profiles q on q.id = p.author_id where p.org_id = x.o or cu_private.map_mine(p.org_id, p.author_id)), '[]'::jsonb)) end
  from (select cu_private.map_org() o) x
$function$;

CREATE OR REPLACE FUNCTION public.complete_marketplace_inquiry(p_inquiry_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  i marketplace_inquiries%rowtype;
  l marketplace_listings%rowtype;
begin
  select * into i from marketplace_inquiries where id = p_inquiry_id for update;
  if not found then raise exception 'inquiry_not_found'; end if;
  if auth.uid() is null or auth.uid() not in (i.seller_id, i.buyer_id) then raise exception 'not_allowed'; end if;
  if i.status = 'completed' then return; end if;
  -- un data package se livre par pack_deliver(), par son vendeur seulement
  if exists (select 1 from marketplace_listings where id = i.listing_id and pack is not null) then raise exception 'pack_seller_only'; end if;
  if i.status <> 'accepted' then raise exception 'inquiry_not_accepted'; end if;

  if i.requested_qty is not null then
    -- vente au stock : le stock a déjà été décompté à l'acceptation
    update marketplace_inquiries set status = 'completed', updated_at = now() where id = i.id;
  else
    select * into l from marketplace_listings where id = i.listing_id;
    update marketplace_inquiries
       set status = 'completed',
           snap_item_name = case when found then l.item_name else snap_item_name end,
           snap_price = coalesce(i.offer_price, case when found then l.price else snap_price end, 0),
           snap_qty = case when found then l.quantity else snap_qty end,
           updated_at = now()
     where id = i.id;
    if found then update marketplace_listings set is_deleted = true where id = l.id; end if;
  end if;
end;
$function$;

notify pgrst, 'reload schema';
