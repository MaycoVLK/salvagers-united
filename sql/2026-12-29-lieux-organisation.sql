-- Map des organisations : les lieux notés par les membres (position exacte, détails, photos), le vote pour un camp.
-- Ouverte organisation par organisation : seules celles de cu_private.org_map y ont accès (Salvagers united pour commencer).
-- À lancer après les fichiers organisations. Peut être relancé sans risque. Ne modifie aucune fonction existante.

create table if not exists cu_private.org_map (org_id uuid primary key references public.orgs(id) on delete cascade);
revoke all on cu_private.org_map from public, anon, authenticated;
insert into cu_private.org_map select id from public.orgs where id = 'a8d4fae5-3d2a-4e4d-af88-62d2e1a537ff' on conflict do nothing;

create table if not exists public.org_places (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.orgs(id) on delete cascade,
  author_id  uuid references public.profiles(id) on delete set null,
  vis        text not null default 'org' check (vis in ('org', 'me')),     -- me : l'auteur seulement
  world      text not null check (world ~ '^[a-z0-9]{2,20}$'),
  lat        double precision not null check (lat between -90 and 90),
  lon        double precision not null check (lon between -180 and 180),
  alt        integer not null default 0 check (alt between -20000 and 5000000),
  kind       text not null check (kind in ('camp', 'cave', 'ore', 'wreck', 'post', 'land', 'view', 'danger')),
  name       text not null check (char_length(name) between 3 and 28),
  note       text check (char_length(note) <= 300),
  details    jsonb not null default '{}' check (jsonb_typeof(details) = 'object' and pg_column_size(details) <= 2000),
  camp       smallint[] check (camp is null or (cardinality(camp) = 5 and 0 <= all (camp) and 5 >= all (camp))),
  photos     text[] not null default '{}' check (cardinality(photos) <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists org_places_org on public.org_places (org_id, created_at desc);
create table if not exists public.org_place_votes (
  user_id  uuid primary key references public.profiles(id) on delete cascade,   -- une voix par joueur
  place_id uuid not null references public.org_places(id) on delete cascade
);
create index if not exists org_place_votes_place on public.org_place_votes (place_id);
-- tables fermées : tout passe par les fonctions
alter table public.org_places enable row level security;
alter table public.org_place_votes enable row level security;
revoke all on public.org_places, public.org_place_votes from public, anon, authenticated;

-- mon organisation, si la map lui est ouverte
create or replace function cu_private.map_org()
returns uuid language sql stable security definer set search_path = public, cu_private as $$
  select m.org_id from public.org_members m join public.orgs o on o.id = m.org_id and o.deleted_at is null join cu_private.org_map x on x.org_id = m.org_id where m.user_id = auth.uid()
$$;
revoke all on function cu_private.map_org() from public, anon, authenticated;

-- lire : null si la map n'est pas ouverte à mon organisation. « now » sert à corriger l'horloge du PC (les astres tournent).
create or replace function public.org_places()
returns jsonb language sql stable security definer set search_path = public, cu_private as $$
  select case when x.o is null then null else jsonb_build_object('now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'my', (select v.place_id from public.org_place_votes v where v.user_id = auth.uid()),
    'places', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'w', p.world, 'la', p.lat, 'lo', p.lon, 'al', p.alt, 'k', p.kind, 'n', p.name, 'note', coalesce(p.note, ''), 'a', p.details, 'c', p.camp, 'ph', p.photos, 'vis', p.vis,
        'at', p.created_at, 'uid', p.author_id, 'by', coalesce(nullif(q.rsi_handle, ''), q.discord_username, '?'),
        'v', (select count(*) from public.org_place_votes v join public.org_members m on m.user_id = v.user_id and m.org_id = p.org_id where v.place_id = p.id)) order by p.created_at desc)
      from public.org_places p left join public.profiles q on q.id = p.author_id where p.org_id = x.o and (p.vis = 'org' or p.author_id = auth.uid())), '[]'::jsonb)) end
  from (select cu_private.map_org() o) x
$$;

-- enregistrer : nouveau lieu (p_id vide), ou modification par son auteur, le chef ou un officier
create or replace function public.org_place_save(p_place jsonb, p_id uuid default null)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); v_org uuid := cu_private.map_org(); old public.org_places; staff boolean; r uuid; ph text[]; n text; t text; w text; v text; d jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if v_org is null then raise exception 'org_not_allowed'; end if;
  staff := exists (select 1 from public.org_members where user_id = me and org_id = v_org and role in ('owner', 'officer'));
  if p_id is not null then
    select * into old from public.org_places where id = p_id and org_id = v_org for update;
    if old.id is null or not (old.author_id is not distinct from me or (staff and old.vis = 'org')) then raise exception 'org_not_allowed'; end if;
  elsif (select count(*) from public.org_places where org_id = v_org) >= 300 then raise exception 'map_full';
  elsif (select count(*) from public.org_places where author_id = me and created_at > now() - interval '1 hour') >= 30 then raise exception 'map_slow'; end if;
  n := left(regexp_replace(trim(coalesce(p_place->>'n', '')), '\s+', ' ', 'g'), 28); if char_length(n) < 3 then raise exception 'map_name'; end if;
  t := nullif(left(trim(coalesce(p_place->>'note', '')), 300), '');
  w := p_place->>'w'; v := case when p_place->>'vis' = 'me' then 'me' else 'org' end; d := case when jsonb_typeof(p_place->'a') = 'object' then p_place->'a' else '{}'::jsonb end;
  if old.id is not null and old.author_id is distinct from me then v := old.vis; end if;    -- seul l'auteur change qui le voit
  -- photos : seulement les nôtres, dans le dossier « places » d'un joueur ; une photo déjà en place le reste
  select coalesce(array_agg(u order by i), '{}') into ph from (select u, i from jsonb_array_elements_text(case when jsonb_typeof(p_place->'ph') = 'array' then p_place->'ph' else '[]'::jsonb end) with ordinality z(u, i) limit 5) q;
  if exists (select 1 from unnest(ph) u where u !~ '^https://hdstkdubotlmlndmuwnl\.supabase\.co/storage/v1/object/public/marketplace-photos/[0-9a-f-]{36}/places/[A-Za-z0-9_-]{4,60}\.(webp|jpg|png)$'
      or not (split_part(u, '/marketplace-photos/', 2) like me::text || '/%' or u = any (coalesce(old.photos, '{}')))) then raise exception 'map_photo'; end if;
  if old.id is null then
    insert into public.org_places (org_id, author_id, vis, world, lat, lon, alt, kind, name, note, details, camp, photos)
    values (v_org, me, v, w, (p_place->>'la')::float8, (p_place->>'lo')::float8, coalesce((p_place->>'al')::int, 0), p_place->>'k', n, t, d,
      case when p_place->>'k' = 'camp' and jsonb_typeof(p_place->'c') = 'array' then array(select x::smallint from jsonb_array_elements_text(p_place->'c') x) end, ph) returning id into r;
  else
    update public.org_places set vis = v, world = w, lat = (p_place->>'la')::float8, lon = (p_place->>'lo')::float8, alt = coalesce((p_place->>'al')::int, 0), kind = p_place->>'k', name = n, note = t, details = d,
      camp = case when p_place->>'k' = 'camp' and jsonb_typeof(p_place->'c') = 'array' then array(select x::smallint from jsonb_array_elements_text(p_place->'c') x) end, photos = ph, updated_at = now() where id = p_id returning id into r;
    if p_place->>'k' <> 'camp' or v = 'me' then delete from public.org_place_votes where place_id = p_id; end if;
  end if;
  return r;
end $$;

-- retirer : son auteur, le chef ou un officier
create or replace function public.org_place_del(p_id uuid)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare v_org uuid := cu_private.map_org();
begin
  delete from public.org_places p where p.id = p_id and p.org_id = v_org and (p.author_id = auth.uid() or (p.vis = 'org' and exists (select 1 from public.org_members where user_id = auth.uid() and org_id = v_org and role in ('owner', 'officer'))));
  if not found then raise exception 'org_not_allowed'; end if;
  return 'ok';
end $$;

-- voter pour un camp (vide : retirer sa voix)
create or replace function public.org_place_vote(p_id uuid default null)
returns text language plpgsql security definer set search_path = public, cu_private as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_id is null then delete from public.org_place_votes where user_id = auth.uid(); return 'ok'; end if;
  if not exists (select 1 from public.org_places where id = p_id and org_id = cu_private.map_org() and kind = 'camp' and vis = 'org') then raise exception 'org_not_allowed'; end if;
  insert into public.org_place_votes (user_id, place_id) values (auth.uid(), p_id) on conflict (user_id) do update set place_id = excluded.place_id;
  return 'ok';
end $$;

revoke all on function public.org_places(), public.org_place_save(jsonb, uuid), public.org_place_del(uuid), public.org_place_vote(uuid) from public, anon;
grant execute on function public.org_places(), public.org_place_save(jsonb, uuid), public.org_place_del(uuid), public.org_place_vote(uuid) to authenticated;

-- un joueur peut effacer ses propres photos de lieux et de couverture (aucune règle ne le permettait : les anciennes restaient)
drop policy if exists "authenticated users can delete their org photos" on storage.objects;
create policy "authenticated users can delete their org photos" on storage.objects for delete to authenticated
  using (bucket_id = 'marketplace-photos' and (storage.foldername(name))[1] = (auth.uid())::text and (storage.foldername(name))[2] in ('places', 'orgs'));

notify pgrst, 'reload schema';
