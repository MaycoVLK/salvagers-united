-- =====================================================================
-- COURIERS UNITED · ORGANISATIONS, 2e lot : description, thème aux couleurs de l'organisation, annuaire complet
-- 1) orgs.about : texte libre (300 caractères), visible de tous.
-- 2) orgs.theme : { "b": style de base ('' Terminal, 'neon', 'bord', 'retro'), "c": couleurs }.
--    Seul org_me() le renvoie : il n'est accessible qu'aux membres. Seul le chef le modifie.
-- 3) org_list() : toutes les organisations, y compris celles qui n'acceptent que sur invitation.
-- À lancer après 2026-12-23-organisations.sql (ne pas relancer celui-là ensuite). Ré-exécutable sans risque.
-- =====================================================================
begin;

alter table public.orgs add column if not exists about text;
alter table public.orgs add column if not exists theme jsonb;
alter table public.orgs drop constraint if exists orgs_about_ok;
alter table public.orgs add constraint orgs_about_ok check (about is null or char_length(about) <= 300);

-- thème : le bon nombre de couleurs pour le style choisi, et rien d'autre que des couleurs
create or replace function cu_private.org_theme_ok(p jsonb)
returns boolean language plpgsql immutable as $$
declare n int; x jsonb;
begin
  if p is null or p = '{}'::jsonb then return true; end if;
  if jsonb_typeof(p) <> 'object' or jsonb_typeof(p->'b') is distinct from 'string' or jsonb_typeof(p->'c') is distinct from 'array' then return false; end if;
  if (select count(*) from jsonb_object_keys(p)) <> 2 then return false; end if;
  n := case p->>'b' when '' then 1 when 'retro' then 1 when 'neon' then 3 when 'bord' then 3 end;
  if n is null or jsonb_array_length(p->'c') <> n then return false; end if;
  for x in select value from jsonb_array_elements(p->'c') loop
    if jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^#[0-9a-f]{6}$' then return false; end if;
  end loop;
  return true;
end $$;
-- logo : uniquement une image déposée sur le site
create or replace function cu_private.org_logo_ok(p text)
returns boolean language sql immutable as $$ select coalesce(p, '') = '' or p ~ '^https://hdstkdubotlmlndmuwnl\.supabase\.co/storage/v1/object/public/[A-Za-z0-9_./%-]+$' $$;
create or replace function cu_private.org_clean_about(p text)
returns text language sql immutable as $$ select nullif(left(regexp_replace(regexp_replace(trim(coalesce(p, '')), '[ \t]+', ' ', 'g'), '\s*\n\s*(\n\s*)*', E'\n', 'g'), 300), '') $$;
revoke all on function cu_private.org_theme_ok(jsonb), cu_private.org_logo_ok(text), cu_private.org_clean_about(text) from public, anon, authenticated;

-- mêmes fonctions qu'avant, avec la description et le thème
drop function if exists public.org_create(text, text, text, text);
drop function if exists public.org_update(text, text, text, text);
create or replace function public.org_create(p_name text, p_glyph text default 'wing', p_door text default 'invite', p_logo text default null, p_about text default null, p_theme jsonb default null)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); n text := cu_private.org_clean_name(p_name); o uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if char_length(n) not between 3 and 28 then raise exception 'org_bad_name'; end if;
  if exists (select 1 from public.org_members where user_id = me) then raise exception 'already_in_org'; end if;
  if (select count(*) from public.orgs where created_by = me and created_at > now() - interval '1 day') >= 5 then raise exception 'org_limit'; end if;
  if not cu_private.org_logo_ok(p_logo) then raise exception 'org_bad_logo'; end if;
  if not cu_private.org_theme_ok(p_theme) then raise exception 'org_bad_theme'; end if;
  begin
    insert into public.orgs (name, glyph, door, logo_url, code, created_by, about, theme)
    values (n, coalesce(p_glyph, 'wing'), coalesce(p_door, 'invite'), nullif(p_logo, ''), cu_private.org_code(), me, cu_private.org_clean_about(p_about), nullif(p_theme, '{}'::jsonb)) returning id into o;
  exception when unique_violation then raise exception 'org_name_taken'; end;
  perform cu_private.org_enter(me, o, 'owner');
  return o;
end $$;

create or replace function public.org_update(p_name text default null, p_glyph text default null, p_door text default null, p_logo text default null, p_about text default null, p_theme jsonb default null)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid; n text := cu_private.org_clean_name(p_name); old text;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role = 'owner';
  if o is null then raise exception 'org_not_allowed'; end if;
  if p_name is not null and char_length(n) not between 3 and 28 then raise exception 'org_bad_name'; end if;
  if not cu_private.org_logo_ok(p_logo) and p_logo is distinct from (select logo_url from public.orgs where id = o) then raise exception 'org_bad_logo'; end if;
  if not cu_private.org_theme_ok(p_theme) then raise exception 'org_bad_theme'; end if;
  select name into old from public.orgs where id = o;
  begin
    update public.orgs set name = case when p_name is null then name else n end, glyph = coalesce(p_glyph, glyph), door = coalesce(p_door, door),
           logo_url = case when p_logo is null then logo_url else nullif(p_logo, '') end,
           about = case when p_about is null then about else cu_private.org_clean_about(p_about) end,      -- null = inchangé, '' = retiré
           theme = case when p_theme is null then theme else nullif(p_theme, '{}'::jsonb) end,            -- null = inchangé, {} = plus de thème
           verified = verified and (p_name is null or n = old)   -- changer de nom fait perdre la vérification
     where id = o;
  exception when unique_violation then raise exception 'org_name_taken'; end;
  return 'ok';
end $$;

create or replace function public.org_me()
returns jsonb language plpgsql stable security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); m public.org_members; o public.orgs; staff boolean;
begin
  if me is null then return null; end if;
  select * into m from public.org_members where user_id = me;
  if not found then
    return jsonb_build_object('org', null, 'pending', (select jsonb_build_object('id', o2.id, 'name', o2.name) from public.org_requests q join public.orgs o2 on o2.id = q.org_id where q.user_id = me and o2.deleted_at is null));
  end if;
  select * into o from public.orgs where id = m.org_id;
  staff := m.role in ('owner', 'officer');
  return jsonb_build_object(
    'org', jsonb_build_object('id', o.id, 'name', o.name, 'glyph', o.glyph, 'logo', o.logo_url, 'door', o.door, 'verified', o.verified, 'role', m.role, 'created_at', o.created_at, 'code', case when staff then o.code end, 'about', o.about, 'theme', o.theme),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), 'avatar', p.avatar_url, 'role', x.role, 'at', x.joined_at)
                  order by case x.role when 'owner' then 0 when 'officer' then 1 else 2 end, x.joined_at), '[]'::jsonb)
                 from public.org_members x join public.profiles p on p.id = x.user_id where x.org_id = o.id),
    'requests', case when staff then (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), 'avatar', p.avatar_url, 'at', q.created_at,
                    'missions', (select count(*) from public.job_takers t where t.taker_id = p.id and t.status = 'validated')) order by q.created_at), '[]'::jsonb)
                 from public.org_requests q join public.profiles p on p.id = q.user_id where q.org_id = o.id) else '[]'::jsonb end,
    'discord', case when staff then (select jsonb_build_object('guild', d.guild_name, 'channel', d.channel_name, 'jobs', d.jobs, 'events', d.events, 'error', d.error) from cu_private.org_discord d where d.org_id = o.id) end
  );
end $$;

create or replace function public.org_peek(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', o.id, 'name', o.name, 'glyph', o.glyph, 'logo', o.logo_url, 'door', o.door, 'verified', o.verified, 'about', o.about,
           'count', (select count(*) from public.org_members m where m.org_id = o.id))
    from public.orgs o where o.code = lower(right(trim(p_code), 10)) and o.deleted_at is null;
$$;

create or replace function public.org_list()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'glyph', q.glyph, 'logo', q.logo_url, 'door', q.door, 'verified', q.verified, 'about', q.about, 'count', q.n) order by q.verified desc, q.n desc, q.name), '[]'::jsonb)
    from (select o.*, (select count(*) from public.org_members m where m.org_id = o.id) n from public.orgs o
           where auth.uid() is not null and o.deleted_at is null order by o.verified desc, n desc, o.name limit 300) q;
$$;

revoke all on function public.org_create(text, text, text, text, text, jsonb), public.org_update(text, text, text, text, text, jsonb), public.org_me(), public.org_list() from public, anon;
grant execute on function public.org_create(text, text, text, text, text, jsonb), public.org_update(text, text, text, text, text, jsonb), public.org_me(), public.org_list() to authenticated;
revoke all on function public.org_peek(text) from public;
grant execute on function public.org_peek(text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';

-- Vérification : 2 colonnes, 2 fonctions
select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'orgs' and column_name in ('about', 'theme')) as colonnes_2,
       (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('org_create', 'org_update')) as fonctions_2;
