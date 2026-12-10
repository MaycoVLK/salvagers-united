-- =====================================================================
-- COURIERS UNITED · Radios des joueurs
-- Les morceaux et pochettes vivent sur Cloudflare R2 (dossier r/<id du joueur>/…) : ici, seulement la fiche de la radio.
--   player_radios : une radio par joueur (nom, genre, pochette, jusqu'à 10 morceaux en JSON), statut de validation
--   radio_save / radio_submit / radio_delete_mine : le joueur
--   admin_radio_review / admin_radio_delete       : les admins (valider, refuser ou retirer, supprimer)
--   radio_quota                                    : place utilisée (garde-fou du stockage gratuit R2, 10 Go)
-- Notifications : radio_pending (admins), radio_ok / radio_ko (créateur).
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create table if not exists public.player_radios (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null unique references public.profiles(id) on delete cascade,
  name          text not null default '',
  genre         text not null default '',
  cover_key     text,
  tracks        jsonb not null default '[]'::jsonb,          -- [{ k:clé R2, t:titre, d:durée (s), b:octets }]
  status        text not null default 'draft' check (status in ('draft', 'pending', 'approved', 'rejected')),
  reject_reason text,
  rights_ok     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  submitted_at  timestamptz,
  reviewed_at   timestamptz,
  reviewed_by   uuid references public.profiles(id) on delete set null
);
create index if not exists player_radios_status_idx on public.player_radios (status, reviewed_at desc);

create or replace function public.cu_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.player_radios enable row level security;
drop policy if exists "radios: approved, own or admin" on public.player_radios;
-- cu_is_admin() (security definer) : les visiteurs non connectés n'ont pas le droit de lire profiles
create policy "radios: approved, own or admin" on public.player_radios for select
  using (status = 'approved' or owner_id = auth.uid() or public.cu_is_admin());
-- aucune écriture directe : tout passe par les fonctions ci-dessous
grant select on public.player_radios to anon, authenticated;

-- toutes les clés R2 d'une radio (morceaux + pochette)
create or replace function public.cu_radio_keys(r public.player_radios) returns text[]
language sql immutable as $$
  select coalesce(array_agg(x->>'k'), '{}') || case when r.cover_key is null then '{}'::text[] else array[r.cover_key] end
    from jsonb_array_elements(coalesce(r.tracks, '[]'::jsonb)) x;
$$;

/* ---------------------------------------------------------------- joueur */
create or replace function public.radio_save(p_name text, p_genre text, p_cover_key text, p_tracks jsonb)
returns public.player_radios language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); pre text; x jsonb; out jsonb := '[]'::jsonb; n int := 0; r public.player_radios;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  pre := 'r/' || me::text || '/';
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'bad_name'; end if;
  if p_cover_key is not null and (left(p_cover_key, length(pre)) <> pre or p_cover_key !~ '^[a-z0-9/_.-]+$') then raise exception 'bad_key'; end if;
  if p_tracks is null or jsonb_typeof(p_tracks) <> 'array' then p_tracks := '[]'::jsonb; end if;
  if jsonb_array_length(p_tracks) > 10 then raise exception 'too_many_tracks'; end if;
  for x in select value from jsonb_array_elements(p_tracks) loop
    if left(coalesce(x->>'k', ''), length(pre)) <> pre or (x->>'k') !~ '^[a-z0-9/_.-]+$' then raise exception 'bad_key'; end if;
    if coalesce((x->>'b')::bigint, 0) > 8650752 then raise exception 'track_too_big'; end if;
    n := n + 1;
    out := out || jsonb_build_array(jsonb_build_object(
      'k', x->>'k',
      't', left(coalesce(nullif(trim(x->>'t'), ''), 'Piste ' || n), 80),
      'd', least(greatest(coalesce((x->>'d')::numeric, 0), 0), 1800)::int,
      'b', greatest(coalesce((x->>'b')::bigint, 0), 0)));
  end loop;
  insert into public.player_radios as pr (owner_id, name, genre, cover_key, tracks, status, updated_at)
  values (me, left(trim(p_name), 40), left(trim(coalesce(p_genre, '')), 30), p_cover_key, out, 'draft', now())
  on conflict (owner_id) do update set
    name = excluded.name, genre = excluded.genre, cover_key = excluded.cover_key, tracks = excluded.tracks,
    status = 'draft', reject_reason = null, rights_ok = false, updated_at = now()   -- toute modification repasse par la validation
  returning * into r;
  return r;
end $$;

create or replace function public.radio_submit(p_rights boolean)
returns public.player_radios language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.player_radios;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if not coalesce(p_rights, false) then raise exception 'rights_required'; end if;
  select * into r from public.player_radios where owner_id = me for update;
  if not found then raise exception 'no_radio'; end if;
  if r.status not in ('draft', 'rejected') then raise exception 'bad_status'; end if;
  if jsonb_array_length(r.tracks) = 0 then raise exception 'no_tracks'; end if;
  update public.player_radios set status = 'pending', rights_ok = true, submitted_at = now(), reject_reason = null, updated_at = now()
   where id = r.id returning * into r;
  insert into public.notifications (user_id, category, ref_id)
    select p.id, 'radio_pending', r.id from public.profiles p where p.role = 'admin';
  return r;
end $$;

-- renvoie les clés R2 à effacer (la fonction /api/radio les supprime ensuite de R2)
create or replace function public.radio_delete_mine()
returns text[] language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.player_radios;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  delete from public.player_radios where owner_id = me returning * into r;
  if not found then return '{}'; end if;
  delete from public.notifications where ref_id = r.id and category in ('radio_pending', 'radio_ok', 'radio_ko');
  return public.cu_radio_keys(r);
end $$;

/* ---------------------------------------------------------------- admins */
-- p_ok = true : la radio passe à l'antenne ; false : refusée (ou retirée si elle était déjà à l'antenne), avec un motif
create or replace function public.admin_radio_review(p_id uuid, p_ok boolean, p_reason text default null)
returns public.player_radios language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.player_radios;
begin
  if not public.cu_is_admin() then raise exception 'not_allowed'; end if;
  select * into r from public.player_radios where id = p_id for update;
  if not found then raise exception 'no_radio'; end if;
  if r.status not in ('pending', 'approved') then raise exception 'bad_status'; end if;
  if not p_ok and char_length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'reason_required'; end if;
  update public.player_radios set
    status = case when p_ok then 'approved' else 'rejected' end,
    reject_reason = case when p_ok then null else left(trim(p_reason), 300) end,
    reviewed_at = now(), reviewed_by = me, updated_at = now()
  where id = p_id returning * into r;
  update public.notifications set read = true where ref_id = p_id and category = 'radio_pending';
  insert into public.notifications (user_id, category, ref_id) values (r.owner_id, case when p_ok then 'radio_ok' else 'radio_ko' end, r.id);
  return r;
end $$;

create or replace function public.admin_radio_delete(p_id uuid)
returns text[] language plpgsql security definer set search_path = public as $$
declare r public.player_radios;
begin
  if not public.cu_is_admin() then raise exception 'not_allowed'; end if;
  delete from public.player_radios where id = p_id returning * into r;
  if not found then return '{}'; end if;
  delete from public.notifications where ref_id = p_id and category in ('radio_pending', 'radio_ok', 'radio_ko');
  return public.cu_radio_keys(r);
end $$;

-- place utilisée sur R2 (octets) : toutes radios confondues et pour le joueur ; vérifiée avant chaque envoi
create or replace function public.radio_quota()
returns table(total_bytes bigint, mine_bytes bigint) language sql stable security definer set search_path = public as $$
  select coalesce(sum((x->>'b')::bigint), 0)::bigint,
         coalesce(sum((x->>'b')::bigint) filter (where r.owner_id = auth.uid()), 0)::bigint
    from public.player_radios r cross join lateral jsonb_array_elements(r.tracks) x;
$$;

revoke all on function public.radio_save(text, text, text, jsonb), public.radio_submit(boolean), public.radio_delete_mine(),
  public.admin_radio_review(uuid, boolean, text), public.admin_radio_delete(uuid), public.radio_quota(), public.cu_is_admin() from public, anon;
grant execute on function public.radio_save(text, text, text, jsonb), public.radio_submit(boolean), public.radio_delete_mine(),
  public.admin_radio_review(uuid, boolean, text), public.admin_radio_delete(uuid), public.radio_quota(), public.cu_is_admin() to authenticated;
grant execute on function public.cu_is_admin() to anon;   -- utilisée par la règle de lecture (renvoie toujours false pour un visiteur)
