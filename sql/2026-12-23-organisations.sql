-- =====================================================================
-- COURIERS UNITED · ORGANISATIONS (V1)
-- 1) orgs / org_members / org_requests : une organisation par joueur, trois rôles (owner, officer, member).
--    Tables fermées : tout passe par des fonctions qui vérifient les droits.
-- 2) jobs.org_id : un job est public (null) ou réservé à une organisation. Un job réservé n'est lisible que par
--    ses membres : tableau, lien direct, équipage, temps réel, fil d'activité, classement, Discord de CU.
-- 3) Discord : le bot annonce les jobs d'une organisation dans SON serveur (salon choisi par elle).
-- 4) Admins du site : ajouter / retirer un membre à la main, vérifier ou supprimer une organisation.
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1) TABLES
-- ---------------------------------------------------------------------
create table if not exists public.orgs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 3 and 28),
  glyph       text not null default 'wing' check (glyph ~ '^[a-z]{2,12}$'),
  logo_url    text check (char_length(logo_url) <= 500),
  door        text not null default 'invite' check (door in ('invite', 'request', 'open')),
  code        text not null unique,
  verified    boolean not null default false,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz                       -- supprimée : jamais effacée, pour que ses anciens jobs restent privés
);
create unique index if not exists orgs_name_uq on public.orgs (lower(name)) where deleted_at is null;

create table if not exists public.org_members (
  user_id     uuid primary key references public.profiles(id) on delete cascade,   -- clé = joueur : une seule organisation à la fois
  org_id      uuid not null references public.orgs(id) on delete cascade,
  role        text not null default 'member' check (role in ('owner', 'officer', 'member')),
  joined_at   timestamptz not null default now()
);
create index if not exists org_members_org on public.org_members (org_id);

create table if not exists public.org_requests (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  org_id      uuid not null references public.orgs(id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index if not exists org_requests_org on public.org_requests (org_id);

alter table public.orgs         enable row level security;
alter table public.org_members  enable row level security;
alter table public.org_requests enable row level security;
revoke all on public.orgs, public.org_members, public.org_requests from anon, authenticated;

create table if not exists cu_private.org_discord (
  org_id       uuid primary key references public.orgs(id) on delete cascade,
  guild_id     text not null,
  guild_name   text,
  channel_id   text not null,
  channel_name text,
  jobs         boolean not null default true,    -- annoncer les jobs
  events       boolean not null default true,    -- annoncer les events
  error        text,                              -- dernier échec (bot retiré, salon supprimé…)
  updated_at   timestamptz not null default now()
);
create table if not exists cu_private.org_job_msgs (
  job_id      uuid primary key references public.jobs(id) on delete cascade,
  org_id      uuid not null,
  channel_id  text not null,
  msg_id      text not null
);
create table if not exists cu_private.org_discord_retry (
  job_id   uuid primary key references public.jobs(id) on delete cascade,
  tries    int not null default 0,
  next_at  timestamptz not null default now()
);
revoke all on cu_private.org_discord, cu_private.org_job_msgs, cu_private.org_discord_retry from public, anon, authenticated;

alter table public.jobs add column if not exists org_id uuid references public.orgs(id) on delete restrict;
create index if not exists jobs_org on public.jobs (org_id) where org_id is not null;

-- ---------------------------------------------------------------------
-- 2) QUI VOIT QUOI
-- ---------------------------------------------------------------------
create or replace function public.cu_my_org()
returns uuid language sql stable security definer set search_path = public as $$
  select org_id from public.org_members where user_id = auth.uid();
$$;
-- le joueur a-t-il une place sur ce job ? (il garde l'accès à ses missions, même terminées)
create or replace function public.cu_job_aboard(p_job uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.job_takers where job_id = p_job and taker_id = auth.uid() and status not in ('abandoned', 'rejected'));
$$;
create or replace function public.cu_job_visible(j public.jobs)
returns boolean language sql stable security definer set search_path = public as $$
  select j.org_id is null or (auth.uid() is not null
    and (j.poster_id = auth.uid() or j.cohost_id is not distinct from auth.uid() or j.org_id = public.cu_my_org() or public.cu_job_aboard(j.id)));
$$;
revoke all on function public.cu_my_org(), public.cu_job_aboard(uuid) from public;
grant execute on function public.cu_my_org(), public.cu_job_aboard(uuid) to anon, authenticated;
revoke all on function public.cu_job_visible(public.jobs) from public, anon, authenticated;

drop policy if exists cu_jobs_read on public.jobs;
create policy cu_jobs_read on public.jobs for select to anon, authenticated using (
  org_id is null
  or poster_id = (select auth.uid())
  or cohost_id = (select auth.uid())
  or org_id = (select public.cu_my_org())
  or public.cu_job_aboard(id)
);
drop policy if exists cu_jobs_insert on public.jobs;
create policy cu_jobs_insert on public.jobs for insert to authenticated with check (
  poster_id = auth.uid() and status = 'open' and taken = 0
  and (org_id is null or (org_id = (select public.cu_my_org()) and category <> 'rescue'))   -- un SOS reste visible de tous
);

-- ---------------------------------------------------------------------
-- 3) JOBS : même code qu'avant, avec le contrôle d'accès
-- ---------------------------------------------------------------------
create or replace function public.job_accept(p_job uuid, p_ship text default null)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid(); prev text; msg_id uuid; sh jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'job_not_found'; end if;
  if j.org_id is not null and j.poster_id <> me and j.org_id is distinct from public.cu_my_org() then raise exception 'job_not_found'; end if;
  if j.poster_id = me and j.ships is null then raise exception 'own_job'; end if;
  if j.status <> 'open' then raise exception 'job_not_open'; end if;
  select status into prev from public.job_takers where job_id = p_job and taker_id = me;
  -- déjà inscrit ; exception : un joueur refusé sur un event peut retenter sur un autre vaisseau
  if prev is not null and prev <> 'abandoned' and not (prev = 'rejected' and public.cu_job_is_group(j)) then raise exception 'already_taken'; end if;
  if j.taken >= j.slots then raise exception 'job_full'; end if;
  if j.ships is not null then
    if p_ship is null then raise exception 'ship_required'; end if;
    select value into sh from jsonb_array_elements(j.ships) where value->>'k' = p_ship;
    if sh is null then raise exception 'ship_not_found'; end if;
    if coalesce((sh->>'taken')::int, 0) >= coalesce((sh->>'slots')::int, 1) then raise exception 'ship_full'; end if;
  else
    p_ship := null;
  end if;
  insert into public.job_takers (job_id, taker_id, status, ship_key) values (p_job, me, 'accepted', p_ship)
    on conflict (job_id, taker_id) do update set status = 'accepted', ship_key = p_ship, proof_url = null, proof_note = null, updated_at = now();
  update public.jobs set taken = taken + 1,
         ships = case when p_ship is null then ships else public.cu_job_ship_add(ships, p_ship, 1) end,
         status = case when taken + 1 >= slots then 'full' else 'open' end, updated_at = now()
   where id = p_job;
  if j.cohost_id is not null and j.cohost_id <> me then perform public.cu_job_notify(j.cohost_id, p_job); end if;
  if j.poster_id = me then return 'ok'; end if;
  perform public.cu_job_notify(j.poster_id, p_job);
  begin
    insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, j.poster_id, '::job::' || jsonb_build_object('a', 'accept', 'id', j.id, 't', j.title, 'c', j.category, 'r', j.reward, 'p', j.is_pirate,
              's', (select value->>'name' from jsonb_array_elements(coalesce(j.ships, '[]'::jsonb)) where value->>'k' = p_ship))::text)
    returning id into msg_id;
    insert into public.notifications (user_id, category, ref_id) values (j.poster_id, 'direct_message', msg_id);
  exception when others then null;
  end;
  return 'ok';
end $$;

-- équipage : version interne (Discord) et version du site (contrôlée)
create or replace function cu_private.job_roster_all(p_job uuid)
returns table (ship_key text, handle text, status text) language sql stable security definer set search_path = public as $$
  select t.ship_key, coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), t.status
    from public.job_takers t left join public.profiles p on p.id = t.taker_id
   where t.job_id = p_job and t.status in ('accepted','submitted','approved','validated')
   order by t.created_at
$$;
revoke all on function cu_private.job_roster_all(uuid) from public, anon, authenticated;
create or replace function public.job_roster(p_job uuid)
returns table (ship_key text, handle text, status text) language sql stable security definer set search_path = public, cu_private as $$
  select r.* from cu_private.job_roster_all(p_job) r
   where exists (select 1 from public.jobs j where j.id = p_job and public.cu_job_visible(j))
$$;

create or replace function public.job_set_cohost(p_job uuid, p_user uuid)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  if j.status not in ('open','full') then raise exception 'already_closed'; end if;
  if not (j.category = 'event' or j.ships is not null) then raise exception 'cohost_group_only'; end if;
  if p_user = j.poster_id then raise exception 'cohost_self'; end if;
  if p_user is not null and not exists (select 1 from public.profiles where id = p_user) then raise exception 'cohost_not_found'; end if;
  if p_user is not null and j.org_id is not null and not exists (select 1 from public.org_members m where m.user_id = p_user and m.org_id = j.org_id) then
    raise exception 'cohost_not_in_org'; end if;
  update public.jobs set cohost_id = p_user, updated_at = now() where id = p_job;
  if p_user is not null and p_user is distinct from j.cohost_id then perform public.cu_job_notify(p_user, p_job); end if;
  return 'ok';
end $$;

-- partager un job : true = réservé à mon organisation, false = ouvert à tout le monde (auteur uniquement)
create or replace function public.job_set_org(p_job uuid, p_org boolean)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; o uuid := public.cu_my_org(); target uuid;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id is distinct from auth.uid() then raise exception 'not_poster'; end if;
  if j.status not in ('open','full') then raise exception 'already_closed'; end if;
  if p_org then
    if j.category = 'rescue' then raise exception 'rescue_public'; end if;
    if o is null then raise exception 'no_org'; end if;
    -- quelqu'un d'extérieur a déjà une place : le job reste public, sinon il perdrait l'accès
    if exists (select 1 from public.job_takers t where t.job_id = p_job and t.taker_id <> j.poster_id and t.status not in ('abandoned','rejected')
                and not exists (select 1 from public.org_members m where m.user_id = t.taker_id and m.org_id = o))
       or (j.cohost_id is not null and not exists (select 1 from public.org_members m where m.user_id = j.cohost_id and m.org_id = o)) then
      raise exception 'org_outsiders'; end if;
    target := o;
  end if;
  if j.org_id is distinct from target then
    update public.jobs set org_id = target, updated_at = now() where id = p_job;
  end if;
  return 'ok';
end $$;
revoke all on function public.job_set_org(uuid, boolean) from public, anon;
grant execute on function public.job_set_org(uuid, boolean) to authenticated;

-- classement et fil d'activité : les jobs réservés n'y figurent pas.
-- On part de la définition en place et on ajoute la condition ; si le texte attendu n'y est plus, on s'arrête net.
do $patch$
declare d text; n text;
begin
  d := pg_get_functiondef('public.leaderboard_people(text,timestamptz,timestamptz)'::regprocedure);
  if position('j.org_id is null' in d) = 0 then
    n := replace(d, 'where p_kind = ''jobber'' and t.status = ''validated'' and t.taker_id <> j.poster_id', 'where p_kind = ''jobber'' and j.org_id is null and t.status = ''validated'' and t.taker_id <> j.poster_id');
    n := replace(n, 'where p_kind = ''jobber'' and j.status = ''completed''', 'where p_kind = ''jobber'' and j.org_id is null and j.status = ''completed''');
    if (length(n) - length(replace(n, 'j.org_id is null', ''))) / length('j.org_id is null') <> 2 then raise exception 'leaderboard_people : définition inattendue'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('public.public_activity()'::regprocedure);
  if position('org_id is null' in d) = 0 then
    n := replace(d, 'where category = ''event'' and status in (''open'',''full'')', 'where org_id is null and category = ''event'' and status in (''open'',''full'')');
    n := replace(n, 'where j.created_at >= since and j.status <> ''cancelled''', 'where j.org_id is null and j.created_at >= since and j.status <> ''cancelled''');
    n := replace(n, 'where j.status = ''completed'' and coalesce(j.updated_at, j.created_at) >= since order by', 'where j.org_id is null and j.status = ''completed'' and coalesce(j.updated_at, j.created_at) >= since order by');
    if (length(n) - length(replace(n, 'org_id is null', ''))) / length('org_id is null') <> 3 then raise exception 'public_activity : définition inattendue'; end if;
    execute n;
  end if;

  d := pg_get_functiondef('cu_private.job_discord_payload(public.jobs,cu_private.discord_hooks)'::regprocedure);
  if position('job_roster_all' in d) = 0 then
    n := replace(d, 'public.job_roster(j.id)', 'cu_private.job_roster_all(j.id)');
    if position('job_roster_all' in n) = 0 then raise exception 'job_discord_payload : définition inattendue'; end if;
    execute n;
  end if;

  -- Discord de CU : un job réservé n'y est jamais annoncé ; s'il y était (il était public), l'annonce est retirée
  d := pg_get_functiondef('cu_private.job_discord_sync(uuid)'::regprocedure);
  if position('j.org_id is not null' in d) = 0 then
    n := replace(d, 'if j.status in (''cancelled'', ''completed'') then', 'if j.org_id is not null or j.status in (''cancelled'', ''completed'') then');
    n := replace(n, 'if coalesce(j.discord_msg_id, '''') = '''' and j.created_at < now() - interval ''20 seconds'' then', 'if j.org_id is null and coalesce(j.discord_msg_id, '''') = '''' and j.created_at < now() - interval ''20 seconds'' then');
    if (length(n) - length(replace(n, 'j.org_id is n', ''))) / length('j.org_id is n') <> 2 then raise exception 'job_discord_sync : définition inattendue'; end if;
    execute n;
  end if;
end $patch$;

-- ---------------------------------------------------------------------
-- 4) DISCORD DE L'ORGANISATION
-- ---------------------------------------------------------------------
create or replace function cu_private.org_discord_later(p_job uuid)
returns void language sql security definer set search_path = public, cu_private as $$
  insert into cu_private.org_discord_retry (job_id, next_at) values (p_job, now() + interval '30 seconds')
  on conflict (job_id) do update set next_at = excluded.next_at;
$$;

create or replace function cu_private.org_discord_sync(p_job uuid)
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare j public.jobs; o cu_private.org_discord; m cu_private.org_job_msgs; h cu_private.discord_hooks; r extensions.http_response; body jsonb; oid uuid;
begin
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
  select * into m from cu_private.org_job_msgs where job_id = p_job;
  oid := coalesce(m.org_id, j.org_id);
  if oid is null then delete from cu_private.org_discord_retry where job_id = p_job; return; end if;

  -- job fini, annulé, ou passé à une autre organisation : l'annonce est retirée du salon
  if m.msg_id is not null and (j.status not in ('open', 'full') or (j.org_id is not null and j.org_id <> m.org_id)) then
    r := cu_private.discord_api('DELETE', '/channels/' || m.channel_id || '/messages/' || m.msg_id);
    if r.status is null or r.status = 429 or r.status >= 500 then perform cu_private.org_discord_later(p_job); return; end if;
    delete from cu_private.org_job_msgs where job_id = p_job;
    m := null; oid := j.org_id;
  end if;
  if oid is null or j.status not in ('open', 'full') then delete from cu_private.org_discord_retry where job_id = p_job; return; end if;

  select * into o from cu_private.org_discord where org_id = oid;
  if not found or (m.msg_id is null and not (case when j.category = 'event' then o.events else o.jobs end)) then
    delete from cu_private.org_discord_retry where job_id = p_job; return;
  end if;
  h.site_url := 'https://www.couriers-united.space';
  body := cu_private.job_discord_payload(j, h);
  body := body || jsonb_build_object('content', replace(body->>'content', '@CREW ALERT ', ''));   -- pas de mention chez eux
  if m.msg_id is null then
    r := cu_private.discord_api('POST', '/channels/' || o.channel_id || '/messages', body);
    if r.status between 200 and 299 then
      insert into cu_private.org_job_msgs (job_id, org_id, channel_id, msg_id) values (p_job, oid, o.channel_id, (r.content::jsonb)->>'id')
        on conflict (job_id) do update set org_id = excluded.org_id, channel_id = excluded.channel_id, msg_id = excluded.msg_id;
    end if;
  else
    r := cu_private.discord_api('PATCH', '/channels/' || m.channel_id || '/messages/' || m.msg_id, body);
    if r.status = 404 then delete from cu_private.org_discord_retry where job_id = p_job; return; end if;   -- message effacé chez eux : on ne le reposte pas
  end if;
  if r.status between 200 and 299 then
    delete from cu_private.org_discord_retry where job_id = p_job;
    if o.error is not null then update cu_private.org_discord set error = null where org_id = oid; end if;
  elsif r.status in (401, 403, 404) then   -- bot retiré ou salon inaccessible : inutile d'insister, l'organisation est prévenue sur sa page
    update cu_private.org_discord set error = 'no_access', updated_at = now() where org_id = oid;
    delete from cu_private.org_discord_retry where job_id = p_job;
  else
    perform cu_private.org_discord_later(p_job);
  end if;
exception when others then
  raise warning 'org_discord_sync: %', sqlerrm;   -- Discord ne doit jamais bloquer le site
  begin perform cu_private.org_discord_later(p_job); exception when others then null; end;
end $$;

create or replace function cu_private.job_discord_alert()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if new.org_id is null then perform cu_private.job_discord_sync(new.id); else perform cu_private.org_discord_sync(new.id); end if;
  return new;
end $$;

create or replace function cu_private.job_discord_update()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if (to_jsonb(new) - 'updated_at' - 'discord_msg_id') is distinct from (to_jsonb(old) - 'updated_at' - 'discord_msg_id') then
    if coalesce(new.discord_msg_id, '') <> '' or (new.org_id is null and new.status in ('open', 'full')) then
      perform cu_private.job_discord_sync(new.id);
    end if;
    if new.org_id is not null or exists (select 1 from cu_private.org_job_msgs m where m.job_id = new.id) then
      perform cu_private.org_discord_sync(new.id);
    end if;
  end if;
  return new;
end $$;

create or replace function cu_private.job_discord_retry_run()
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare x record;
begin
  delete from cu_private.job_discord_retry where tries >= 5;
  for x in select job_id from cu_private.job_discord_retry where next_at <= now() order by next_at limit 10 loop
    update cu_private.job_discord_retry set tries = tries + 1, next_at = now() + interval '1 minute' where job_id = x.job_id;
    perform cu_private.job_discord_sync(x.job_id);
  end loop;
  delete from cu_private.org_discord_retry where tries >= 5;
  for x in select job_id from cu_private.org_discord_retry where next_at <= now() order by next_at limit 10 loop
    update cu_private.org_discord_retry set tries = tries + 1, next_at = now() + interval '1 minute' where job_id = x.job_id;
    perform cu_private.org_discord_sync(x.job_id);
  end loop;
exception when others then
  raise warning 'job_discord_retry_run: %', sqlerrm;
end $$;

-- lien d'invitation du bot (chef et officiers) : voir le salon, écrire, joindre une carte
create or replace function public.org_discord_invite()
returns jsonb language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare r extensions.http_response; c jsonb;
begin
  if not exists (select 1 from public.org_members where user_id = auth.uid() and role in ('owner', 'officer')) then raise exception 'org_not_allowed'; end if;
  r := cu_private.discord_api('GET', '/applications/@me');
  if r.status is distinct from 200 then return jsonb_build_object('ok', false, 'why', 'bot_down'); end if;
  c := r.content::jsonb;
  if not coalesce((c->>'bot_public')::boolean, false) then return jsonb_build_object('ok', false, 'why', 'bot_private'); end if;
  return jsonb_build_object('ok', true, 'url', 'https://discord.com/oauth2/authorize?client_id=' || (c->>'id') || '&scope=bot&permissions=19456');
end $$;

-- relier un salon : on vérifie que le bot y a accès ET que le joueur gère bien ce serveur, puis on envoie un message d'essai
create or replace function public.org_discord_link(p_link text)
returns jsonb language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare o uuid; did text; g text; c text; r extensions.http_response; ch jsonb; gu jsonb; mem jsonb; perm bigint := 0; x jsonb; nm text;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role in ('owner', 'officer');
  if o is null then raise exception 'org_not_allowed'; end if;
  g := substring(p_link from 'discord(?:app)?\.com/channels/([0-9]{15,22})/[0-9]{15,22}');
  c := substring(p_link from 'discord(?:app)?\.com/channels/[0-9]{15,22}/([0-9]{15,22})');
  if g is null or c is null then return jsonb_build_object('ok', false, 'why', 'bad_link'); end if;
  select coalesce(i.identity_data->>'sub', i.provider_id) into did from auth.identities i where i.user_id = auth.uid() and i.provider = 'discord' limit 1;
  if did is null then return jsonb_build_object('ok', false, 'why', 'not_manager'); end if;
  r := cu_private.discord_api('GET', '/channels/' || c);
  if r.status is null or r.status = 429 or r.status >= 500 then return jsonb_build_object('ok', false, 'why', 'bot_down'); end if;
  if r.status <> 200 then return jsonb_build_object('ok', false, 'why', 'no_access'); end if;
  ch := r.content::jsonb;
  if ch->>'guild_id' is distinct from g or coalesce((ch->>'type')::int, -1) not in (0, 5) then return jsonb_build_object('ok', false, 'why', 'bad_link'); end if;
  r := cu_private.discord_api('GET', '/guilds/' || g);
  if r.status is distinct from 200 then return jsonb_build_object('ok', false, 'why', 'no_access'); end if;
  gu := r.content::jsonb;
  if gu->>'owner_id' is distinct from did then
    r := cu_private.discord_api('GET', '/guilds/' || g || '/members/' || did);
    if r.status is distinct from 200 then return jsonb_build_object('ok', false, 'why', 'not_manager'); end if;
    mem := r.content::jsonb;
    for x in select value from jsonb_array_elements(gu->'roles') loop
      if x->>'id' = g or (mem->'roles') ? (x->>'id') then perm := perm | (x->>'permissions')::bigint; end if;
    end loop;
    if (perm & 8) = 0 and (perm & 32) = 0 then return jsonb_build_object('ok', false, 'why', 'not_manager'); end if;   -- administrateur ou « Gérer le serveur »
  end if;
  select name into nm from public.orgs where id = o;
  r := cu_private.discord_api('POST', '/channels/' || c || '/messages', jsonb_build_object('content',
        '✅ **' || replace(nm, '*', '') || '** is linked. Its jobs and events from Couriers United will show up here.', 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb)));
  if r.status is null or r.status not between 200 and 299 then return jsonb_build_object('ok', false, 'why', 'cannot_send'); end if;
  insert into cu_private.org_discord (org_id, guild_id, guild_name, channel_id, channel_name) values (o, g, left(gu->>'name', 100), c, left(ch->>'name', 100))
    on conflict (org_id) do update set guild_id = excluded.guild_id, guild_name = excluded.guild_name, channel_id = excluded.channel_id,
      channel_name = excluded.channel_name, error = null, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.org_discord_set(p_jobs boolean, p_events boolean, p_off boolean default false)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role in ('owner', 'officer');
  if o is null then raise exception 'org_not_allowed'; end if;
  if p_off then delete from cu_private.org_discord where org_id = o;
  else update cu_private.org_discord set jobs = coalesce(p_jobs, jobs), events = coalesce(p_events, events), updated_at = now() where org_id = o; end if;
  return 'ok';
end $$;

-- ---------------------------------------------------------------------
-- 5) VIE D'UNE ORGANISATION
-- ---------------------------------------------------------------------
create or replace function cu_private.org_code() returns text language sql volatile as $$ select left(replace(gen_random_uuid()::text, '-', ''), 10) $$;
create or replace function cu_private.org_ping(p_user uuid, p_cat text, p_org uuid)
returns void language plpgsql security definer set search_path = public as $$
begin insert into public.notifications (user_id, category, ref_id) values (p_user, p_cat, p_org);
exception when others then null; end $$;
create or replace function cu_private.org_clean_name(p text) returns text language sql immutable as $$ select regexp_replace(trim(coalesce(p, '')), '\s+', ' ', 'g') $$;

-- départ ou exclusion : les places prises sur les jobs réservés encore ouverts sont libérées
create or replace function cu_private.org_release(p_user uuid, p_org uuid)
returns void language plpgsql security definer set search_path = public as $$
declare x record;
begin
  for x in select j.id, t.ship_key, t.status from public.jobs j join public.job_takers t on t.job_id = j.id
            where j.org_id = p_org and j.status in ('open', 'full') and t.taker_id = p_user and t.status in ('accepted', 'submitted', 'approved')
            order by j.id for update of j loop
    update public.job_takers set status = 'abandoned', updated_at = now() where job_id = x.id and taker_id = p_user;
    update public.jobs set taken = greatest(taken - 1, 0), ships = case when x.ship_key is null or ships is null then ships else public.cu_job_ship_add(ships, x.ship_key, -1) end,
           status = 'open', updated_at = now() where id = x.id;
  end loop;
  update public.jobs set cohost_id = null where org_id = p_org and cohost_id = p_user and status in ('open', 'full');
  -- ses propres jobs réservés n'ont plus de public : ils sont annulés
  update public.jobs set status = 'cancelled', updated_at = now() where org_id = p_org and poster_id = p_user and status in ('open', 'full');
end $$;

create or replace function cu_private.org_enter(p_user uuid, p_org uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.orgs where id = p_org and deleted_at is null for update;   -- verrou : deux arrivées en même temps ne dépassent pas la limite
  if not found then raise exception 'org_not_found'; end if;
  if (select count(*) from public.org_members where org_id = p_org) >= 500 then raise exception 'org_full'; end if;
  begin insert into public.org_members (user_id, org_id, role) values (p_user, p_org, p_role);
  exception when unique_violation then raise exception 'already_in_org'; end;
  delete from public.org_requests where user_id = p_user;
end $$;

create or replace function public.org_create(p_name text, p_glyph text default 'wing', p_door text default 'invite', p_logo text default null)
returns uuid language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); n text := cu_private.org_clean_name(p_name); o uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if char_length(n) not between 3 and 28 then raise exception 'org_bad_name'; end if;
  if exists (select 1 from public.org_members where user_id = me) then raise exception 'already_in_org'; end if;
  if (select count(*) from public.orgs where created_by = me and created_at > now() - interval '1 day') >= 5 then raise exception 'org_limit'; end if;
  begin
    insert into public.orgs (name, glyph, door, logo_url, code, created_by)
    values (n, coalesce(p_glyph, 'wing'), coalesce(p_door, 'invite'), nullif(p_logo, ''), cu_private.org_code(), me) returning id into o;
  exception when unique_violation then raise exception 'org_name_taken'; end;
  perform cu_private.org_enter(me, o, 'owner');
  return o;
end $$;

create or replace function public.org_update(p_name text default null, p_glyph text default null, p_door text default null, p_logo text default null)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid; n text := cu_private.org_clean_name(p_name); old text;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role = 'owner';
  if o is null then raise exception 'org_not_allowed'; end if;
  if p_name is not null and char_length(n) not between 3 and 28 then raise exception 'org_bad_name'; end if;
  select name into old from public.orgs where id = o;
  begin
    update public.orgs set name = case when p_name is null then name else n end, glyph = coalesce(p_glyph, glyph), door = coalesce(p_door, door),
           logo_url = case when p_logo is null then logo_url else nullif(p_logo, '') end,
           verified = verified and (p_name is null or n = old)   -- changer de nom fait perdre la vérification
     where id = o;
  exception when unique_violation then raise exception 'org_name_taken'; end;
  return 'ok';
end $$;

create or replace function public.org_new_code()
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid; c text;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role in ('owner', 'officer');
  if o is null then raise exception 'org_not_allowed'; end if;
  update public.orgs set code = cu_private.org_code() where id = o returning code into c;
  return c;
end $$;

-- tout l'écran en un appel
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
    'org', jsonb_build_object('id', o.id, 'name', o.name, 'glyph', o.glyph, 'logo', o.logo_url, 'door', o.door, 'verified', o.verified, 'role', m.role, 'created_at', o.created_at, 'code', case when staff then o.code end),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), 'avatar', p.avatar_url, 'role', x.role, 'at', x.joined_at)
                  order by case x.role when 'owner' then 0 when 'officer' then 1 else 2 end, x.joined_at), '[]'::jsonb)
                 from public.org_members x join public.profiles p on p.id = x.user_id where x.org_id = o.id),
    'requests', case when staff then (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), 'avatar', p.avatar_url, 'at', q.created_at,
                    'missions', (select count(*) from public.job_takers t where t.taker_id = p.id and t.status = 'validated')) order by q.created_at), '[]'::jsonb)
                 from public.org_requests q join public.profiles p on p.id = q.user_id where q.org_id = o.id) else '[]'::jsonb end,
    'discord', case when staff then (select jsonb_build_object('guild', d.guild_name, 'channel', d.channel_name, 'jobs', d.jobs, 'events', d.events, 'error', d.error) from cu_private.org_discord d where d.org_id = o.id) end
  );
end $$;

-- carte d'une organisation à partir de son lien (visible avant de se connecter)
create or replace function public.org_peek(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', o.id, 'name', o.name, 'glyph', o.glyph, 'logo', o.logo_url, 'door', o.door, 'verified', o.verified,
           'count', (select count(*) from public.org_members m where m.org_id = o.id))
    from public.orgs o where o.code = lower(right(trim(p_code), 10)) and o.deleted_at is null;
$$;
-- organisations qui recrutent (porte ouverte ou sur demande)
create or replace function public.org_list()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name, 'glyph', q.glyph, 'logo', q.logo_url, 'door', q.door, 'verified', q.verified, 'count', q.n) order by q.verified desc, q.n desc, q.name), '[]'::jsonb)
    from (select o.*, (select count(*) from public.org_members m where m.org_id = o.id) n from public.orgs o
           where auth.uid() is not null and o.deleted_at is null and o.door in ('open', 'request') order by n desc limit 40) q;
$$;

-- rejoindre : par lien (code) ou depuis la liste (id). Renvoie « in » ou « asked ».
create or replace function public.org_join(p_code text default null, p_org uuid default null)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); o public.orgs; x record;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_code is not null then select * into o from public.orgs where code = lower(right(trim(p_code), 10)) and deleted_at is null;
  else select * into o from public.orgs where id = p_org and deleted_at is null and door <> 'invite'; end if;
  if o.id is null then raise exception 'org_not_found'; end if;
  if exists (select 1 from public.org_members where user_id = me) then raise exception 'already_in_org'; end if;
  if o.door = 'request' then
    insert into public.org_requests (user_id, org_id) values (me, o.id) on conflict (user_id) do update set org_id = excluded.org_id, created_at = now()
      where org_requests.org_id <> excluded.org_id;
    if found then for x in select user_id from public.org_members where org_id = o.id and role in ('owner', 'officer') loop perform cu_private.org_ping(x.user_id, 'org_request', o.id); end loop; end if;
    return 'asked';
  end if;
  perform cu_private.org_enter(me, o.id, 'member');
  return 'in';
end $$;
create or replace function public.org_cancel_request()
returns text language sql security definer set search_path = public as $$ delete from public.org_requests where user_id = auth.uid(); select 'ok'::text; $$;

create or replace function public.org_answer(p_user uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role in ('owner', 'officer');
  if o is null then raise exception 'org_not_allowed'; end if;
  delete from public.org_requests where user_id = p_user and org_id = o;
  if not found then raise exception 'org_no_request'; end if;
  if p_ok then perform cu_private.org_enter(p_user, o, 'member'); perform cu_private.org_ping(p_user, 'org_in', o); end if;
  return 'ok';
end $$;

-- rôle : le chef nomme les officiers, et peut transmettre l'organisation
create or replace function public.org_set_role(p_user uuid, p_role text)
returns text language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if p_role not in ('owner', 'officer', 'member') then raise exception 'bad_role'; end if;
  select org_id into o from public.org_members where user_id = auth.uid() and role = 'owner' for update;
  if o is null or p_user = auth.uid() then raise exception 'org_not_allowed'; end if;
  update public.org_members set role = p_role where user_id = p_user and org_id = o;
  if not found then raise exception 'org_not_member'; end if;
  if p_role = 'owner' then update public.org_members set role = 'officer' where user_id = auth.uid(); end if;
  return 'ok';
end $$;

create or replace function public.org_kick(p_user uuid)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare a public.org_members; b public.org_members;
begin
  select * into a from public.org_members where user_id = auth.uid();
  select * into b from public.org_members where user_id = p_user for update;
  if a.org_id is null or b.org_id is distinct from a.org_id or p_user = auth.uid()
     or not (a.role = 'owner' or (a.role = 'officer' and b.role = 'member')) then raise exception 'org_not_allowed'; end if;
  perform cu_private.org_release(p_user, a.org_id);
  delete from public.org_members where user_id = p_user;
  return 'ok';
end $$;

create or replace function cu_private.org_close(p_org uuid)
returns void language plpgsql security definer set search_path = public, cu_private as $$
begin
  update public.jobs set status = 'cancelled', updated_at = now() where org_id = p_org and status in ('open', 'full');
  update public.orgs set deleted_at = now(), code = cu_private.org_code() where id = p_org;
  delete from public.org_requests where org_id = p_org;
  delete from cu_private.org_discord where org_id = p_org;
  delete from public.org_members where org_id = p_org;
end $$;

-- quitter : le chef doit d'abord transmettre l'organisation, sauf s'il est seul (elle disparaît alors avec lui)
create or replace function public.org_leave()
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare a public.org_members;
begin
  select * into a from public.org_members where user_id = auth.uid() for update;
  if not found then raise exception 'org_not_member'; end if;
  perform 1 from public.orgs where id = a.org_id for update;
  if a.role = 'owner' then
    if (select count(*) from public.org_members where org_id = a.org_id) > 1 then raise exception 'org_owner_leave'; end if;
    perform cu_private.org_close(a.org_id);
    return 'closed';
  end if;
  perform cu_private.org_release(auth.uid(), a.org_id);
  delete from public.org_members where user_id = auth.uid();
  return 'ok';
end $$;
create or replace function public.org_delete()
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role = 'owner';
  if o is null then raise exception 'org_not_allowed'; end if;
  perform cu_private.org_close(o);
  return 'ok';
end $$;

-- ---------------------------------------------------------------------
-- 6) ADMINS DU SITE
-- ---------------------------------------------------------------------
create or replace function public.admin_orgs()
returns jsonb language plpgsql stable security definer set search_path = public, cu_private as $$
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'glyph', o.glyph, 'logo', o.logo_url, 'door', o.door, 'verified', o.verified, 'created_at', o.created_at,
      'discord', exists (select 1 from cu_private.org_discord d where d.org_id = o.id),
      'members', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), 'avatar', p.avatar_url, 'role', m.role)
                    order by case m.role when 'owner' then 0 when 'officer' then 1 else 2 end, m.joined_at), '[]'::jsonb)
                   from public.org_members m join public.profiles p on p.id = m.user_id where m.org_id = o.id)) order by o.created_at desc), '[]'::jsonb)
    from public.orgs o where o.deleted_at is null);
end $$;

-- ajouter un joueur à la main (ou changer son rôle). p_move : le retirer d'abord de son organisation actuelle.
create or replace function public.admin_org_add(p_org uuid, p_user uuid, p_role text default 'member', p_move boolean default false)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare cur public.org_members;
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  if p_role not in ('owner', 'officer', 'member') then raise exception 'bad_role'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'org_not_member'; end if;
  if not exists (select 1 from public.orgs where id = p_org and deleted_at is null) then raise exception 'org_not_found'; end if;
  select * into cur from public.org_members where user_id = p_user for update;
  if cur.org_id = p_org then
    if cur.role = 'owner' and p_role <> 'owner' then raise exception 'org_needs_owner'; end if;   -- nommer d'abord un autre chef
  elsif cur.org_id is not null then
    if not p_move then raise exception 'already_in_org'; end if;
    if cur.role = 'owner' then
      if (select count(*) from public.org_members where org_id = cur.org_id) > 1 then raise exception 'org_owner_leave'; end if;
      perform cu_private.org_close(cur.org_id);
    else
      perform cu_private.org_release(p_user, cur.org_id);
      delete from public.org_members where user_id = p_user;
    end if;
  end if;
  if p_role = 'owner' then update public.org_members set role = 'officer' where org_id = p_org and role = 'owner' and user_id <> p_user; end if;
  if cur.org_id = p_org then update public.org_members set role = p_role where user_id = p_user;
  else perform cu_private.org_enter(p_user, p_org, p_role); perform cu_private.org_ping(p_user, 'org_in', p_org); end if;
  return 'ok';
end $$;

create or replace function public.admin_org_remove(p_org uuid, p_user uuid)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare cur public.org_members;
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  select * into cur from public.org_members where user_id = p_user and org_id = p_org for update;
  if not found then raise exception 'org_not_member'; end if;
  if cur.role = 'owner' then raise exception 'org_needs_owner'; end if;
  perform cu_private.org_release(p_user, p_org);
  delete from public.org_members where user_id = p_user;
  return 'ok';
end $$;
create or replace function public.admin_org_verify(p_org uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  update public.orgs set verified = p_ok where id = p_org and deleted_at is null;
  return 'ok';
end $$;
create or replace function public.admin_org_delete(p_org uuid)
returns text language plpgsql security definer set search_path = public, cu_private as $$
begin
  if not public.cu_is_admin() then raise exception 'admin only'; end if;
  perform cu_private.org_close(p_org);
  return 'ok';
end $$;

-- ---------------------------------------------------------------------
-- 7) DROITS D'APPEL
-- ---------------------------------------------------------------------
do $g$
declare f text;
begin
  foreach f in array array['org_create(text,text,text,text)','org_update(text,text,text,text)','org_new_code()','org_me()','org_list()','org_join(text,uuid)','org_cancel_request()','org_answer(uuid,boolean)',
    'org_set_role(uuid,text)','org_kick(uuid)','org_leave()','org_delete()','org_discord_invite()','org_discord_link(text)','org_discord_set(boolean,boolean,boolean)',
    'admin_orgs()','admin_org_add(uuid,uuid,text,boolean)','admin_org_remove(uuid,uuid)','admin_org_verify(uuid,boolean)','admin_org_delete(uuid)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['org_discord_later(uuid)','org_discord_sync(uuid)','org_code()','org_ping(uuid,text,uuid)','org_clean_name(text)','org_release(uuid,uuid)','org_enter(uuid,uuid,text)','org_close(uuid)'] loop
    execute 'revoke all on function cu_private.' || f || ' from public, anon, authenticated';
  end loop;
end $g$;
revoke all on function public.org_peek(text) from public;
grant execute on function public.org_peek(text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';

-- Vérification : 3 tables, la colonne org_id, et aucun job réservé pour l'instant
select (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('orgs','org_members','org_requests')) as tables_ok_3,
       (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'jobs' and column_name = 'org_id') as colonne_ok_1,
       (select count(*) from public.jobs where org_id is not null) as jobs_reserves_0;
