-- =====================================================================
-- COURIERS UNITED · « Dispo crew » (multicrew)
-- Un joueur se signale disponible pour rejoindre un équipage : rôles, système, petite note.
--   · le statut expire tout seul (1 à 4 h, 3 h par défaut) : pas de « fantômes » dans la liste ;
--     à l'expiration, le joueur reçoit une notification (site + overlay) pour le remettre en un clic ;
--   · un message Discord, dans le salon dédié, est tenu à jour en permanence (liste des joueurs dispo) ;
--   · avec un bot Discord (optionnel, voir la fin) : le nom du salon affiche le compteur
--     (ex : crew-available-3) et le joueur reçoit aussi un MP quand son statut expire.
-- Aucun secret ici : les URL / jetons Discord se rangent dans cu_private (voir les 2 blocs à la fin).
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================
do $$ begin create extension if not exists http with schema extensions; exception when others then raise notice 'extension http : %', sqlerrm; end $$;

-- ---------------------------------------------------------------------
-- 1. Les joueurs dispo
-- ---------------------------------------------------------------------
create table if not exists public.crew_lfg (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  roles      text[] not null default '{}',
  note       text check (note is null or char_length(note) <= 80),
  system     text not null default 'Any' check (system in ('Stanton','Pyro','Nyx','Any')),
  hours      int  not null default 3 check (hours between 1 and 4),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists cu_crew_lfg_exp_idx on public.crew_lfg (expires_at);
alter table public.crew_lfg enable row level security;
grant select on public.crew_lfg to anon, authenticated;
drop policy if exists cu_crew_read on public.crew_lfg;
-- un statut expiré n'est plus visible, même si le nettoyage n'est pas encore passé
create policy cu_crew_read on public.crew_lfg for select to anon, authenticated using (expires_at > now());
-- aucune écriture directe : tout passe par crew_set() ci-dessous

-- temps réel (la liste du site et de l'overlay se met à jour toute seule)
do $$ begin
  alter publication supabase_realtime add table public.crew_lfg;
exception when others then null; end $$;

-- ---------------------------------------------------------------------
-- 2. Se mettre dispo / prolonger / couper (le joueur connecté uniquement)
-- ---------------------------------------------------------------------
create or replace function public.crew_set(p_on boolean, p_hours int default 3, p_roles text[] default '{}',
                                           p_system text default 'Any', p_note text default null)
returns public.crew_lfg language plpgsql security definer set search_path = public, cu_private as $$
declare uid uuid := auth.uid(); h int; r text[]; row public.crew_lfg;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if not p_on then
    delete from public.crew_lfg where user_id = uid;
    perform cu_private.crew_board_sync();
    return null;
  end if;
  h := least(4, greatest(1, coalesce(p_hours, 3)));
  -- rôles connus uniquement, sans doublon, 6 max
  select coalesce(array_agg(distinct x), '{}') into r from unnest(coalesce(p_roles, '{}')) x
   where x in ('pilot','gunner','engineer','medic','mining','salvage','cargo','fighter','fps');
  r := r[1:6];
  insert into public.crew_lfg as c (user_id, roles, note, system, hours, started_at, expires_at)
  values (uid, r, nullif(left(trim(coalesce(p_note, '')), 80), ''),
          case when p_system in ('Stanton','Pyro','Nyx') then p_system else 'Any' end, h, now(), now() + make_interval(hours => h))
  on conflict (user_id) do update set
    roles = excluded.roles, note = excluded.note, system = excluded.system, hours = excluded.hours,
    -- on garde l'heure de départ si le statut était encore actif (simple prolongation)
    started_at = case when c.expires_at > now() then c.started_at else now() end,
    expires_at = excluded.expires_at
  returning * into row;
  perform cu_private.crew_board_sync();
  return row;
end $$;
revoke all on function public.crew_set(boolean, int, text[], text, text) from public, anon;
grant execute on function public.crew_set(boolean, int, text[], text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Discord : réglages privés (jamais lisibles depuis le site)
-- ---------------------------------------------------------------------
alter table cu_private.discord_hooks add column if not exists channel_id text;   -- salon à renommer (option bot)
create table if not exists cu_private.discord_bot (
  id      int primary key default 1 check (id = 1),
  token   text not null,          -- jeton du bot (Discord Developer Portal > Bot > Reset Token)
  enabled boolean not null default true
);
revoke all on cu_private.discord_bot from public, anon, authenticated;
create table if not exists cu_private.crew_state (
  id           int primary key default 1 check (id = 1),
  board_msg_id text,                                      -- message tenu à jour dans le salon
  chan_name    text,                                      -- dernier nom donné au salon
  renamed_at   timestamptz,
  name_on      text not null default '🟢-crew-available-{n}',
  name_off     text not null default '⚫-crew-available-0'
);
insert into cu_private.crew_state (id) values (1) on conflict do nothing;
revoke all on cu_private.crew_state from public, anon, authenticated;

-- appel HTTP synchrone vers l'API Discord avec le bot (renvoie null si pas de bot)
create or replace function cu_private.discord_api(p_method text, p_path text, p_body jsonb default null)
returns extensions.http_response language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare b cu_private.discord_bot; r extensions.http_response;
begin
  select * into b from cu_private.discord_bot where id = 1 and enabled;
  if not found then return null; end if;
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '4000'); exception when others then null; end;
  r := extensions.http((p_method, 'https://discord.com/api/v10' || p_path,
        array[extensions.http_header('Authorization', 'Bot ' || b.token)], 'application/json',
        case when p_body is null then null else p_body::text end)::extensions.http_request);
  return r;
end $$;
revoke all on function cu_private.discord_api(text, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Le message « Crew available » du salon (en anglais), publié puis modifié
-- ---------------------------------------------------------------------
create or replace function cu_private.crew_board_payload(h cu_private.discord_hooks)
returns jsonb language plpgsql security definer set search_path = public, cu_private as $$
declare n int; lines text; emb jsonb; ts bigint := extract(epoch from now())::bigint;
begin
  select count(*) into n from public.crew_lfg where expires_at > now();
  select string_agg(line, E'\n') into lines from (
    select '🟢 **' || coalesce(nullif(p.rsi_handle, ''), p.discord_username, 'Player') || '**'
        || coalesce(' · ' || nullif(array_to_string(array(select
             case x when 'pilot' then 'Pilot' when 'gunner' then 'Gunner' when 'engineer' then 'Engineer'
                    when 'medic' then 'Medic' when 'mining' then 'Mining' when 'salvage' then 'Salvage'
                    when 'cargo' then 'Cargo' when 'fighter' then 'Fighter' when 'fps' then 'FPS' else x end
             from unnest(c.roles) x), ', '), ''), '')
        || ' · ' || case when c.system = 'Any' then 'Any system' else c.system end
        || ' · until <t:' || extract(epoch from c.expires_at)::bigint || ':t>'
        || coalesce(E'\n   *' || replace(replace(c.note, '*', ''), '_', ' ') || '*', '') as line
      from public.crew_lfg c join public.profiles p on p.id = c.user_id
     where c.expires_at > now()
     order by c.started_at
     limit 25) z;
  emb := jsonb_build_object(
    'title', case when n = 0 then 'No crew available right now' when n = 1 then '1 player available for crew' else n || ' players available for crew' end,
    'url', h.site_url || '/?crew',
    'description', case when n = 0
      then 'Looking for a crew? Turn on **Available for crew** on the website (Jobs) or in the in-game overlay, and you will show up here.'
      else left(lines, 3800) || case when n > 25 then E'\n…and ' || (n - 25) || ' more on the website.' else '' end
             || E'\n\nNeed crew? Message them on the website, or turn yours on in **Jobs**.' end,
    'color', case when n = 0 then 5592405 else 4448398 end,
    'footer', jsonb_build_object('text', 'Couriers United · Crew board · updates live'),
    'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
  return jsonb_build_object('content', '', 'embeds', jsonb_build_array(emb), 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb));
end $$;

create or replace function cu_private.crew_board_sync()
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; st cu_private.crew_state; body jsonb; r extensions.http_response; mid text;
begin
  select * into h from cu_private.discord_hooks where key = 'crew' and enabled;
  if not found then return; end if;
  select * into st from cu_private.crew_state where id = 1;
  body := cu_private.crew_board_payload(h);
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '4000'); exception when others then null; end;
  if coalesce(st.board_msg_id, '') <> '' then
    r := extensions.http(('PATCH', h.url || '/messages/' || st.board_msg_id, array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
    if r.status between 200 and 299 then return; end if;
    if r.status <> 404 then raise warning 'crew board edit %: %', r.status, left(r.content, 300); return; end if;
    -- 404 : le message a été supprimé dans Discord → on en publie un nouveau
  end if;
  r := extensions.http(('POST', h.url || '?wait=true', array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
  if r.status between 200 and 299 then
    mid := (r.content::jsonb)->>'id';
    update cu_private.crew_state set board_msg_id = mid where id = 1;
  else
    raise warning 'crew board post %: %', r.status, left(r.content, 300);
  end if;
exception when others then
  raise warning 'crew_board_sync: %', sqlerrm;   -- Discord ne doit jamais bloquer le site
end $$;

-- (le message est mis à jour par crew_set() et par le nettoyage des expirations)
drop trigger if exists cu_crew_board on public.crew_lfg;

-- ---------------------------------------------------------------------
-- 5. Toutes les 5 minutes : expirations, rappel au joueur, compteur dans le nom du salon
-- ---------------------------------------------------------------------
create or replace function cu_private.crew_tick()
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare
  x record; h cu_private.discord_hooks; st cu_private.crew_state; n int; want text; r extensions.http_response;
  did text; dm text; site text := 'https://www.couriers-united.space'; expired int := 0;
begin
  select * into h from cu_private.discord_hooks where key = 'crew' and enabled;
  if found then site := regexp_replace(h.site_url, '://(couriers-united)', '://www.\1'); end if;

  -- a) statuts expirés : notification site/overlay + MP Discord (si bot), puis suppression
  for x in delete from public.crew_lfg where expires_at <= now() returning user_id, hours loop
    expired := expired + 1;
    begin
      insert into public.notifications (user_id, category, ref_id) values (x.user_id, 'crew_expired', null);
    exception when others then raise warning 'crew notif: %', sqlerrm; end;
    begin
      select coalesce(i.identity_data->>'sub', i.provider_id) into did
        from auth.identities i where i.user_id = x.user_id and i.provider = 'discord' limit 1;
      if did is not null then
        r := cu_private.discord_api('POST', '/users/@me/channels', jsonb_build_object('recipient_id', did));
        if r is not null and r.status between 200 and 299 then
          dm := (r.content::jsonb)->>'id';
          perform cu_private.discord_api('POST', '/channels/' || dm || '/messages', jsonb_build_object(
            'content', '⏱️ Your **crew availability** on Couriers United has expired after ' || x.hours || 'h.' || E'\n'
                    || 'Still playing? Turn it back on in one click: ' || site || '/?crew=on'));
        end if;
      end if;
    exception when others then raise warning 'crew dm: %', sqlerrm; end;   -- MP fermés : tant pis, la notif du site suffit
  end loop;
  if expired > 0 then perform cu_private.crew_board_sync(); end if;

  -- b) compteur dans le nom du salon (bot uniquement ; Discord limite à 2 renommages / 10 min)
  if h.channel_id is not null and exists (select 1 from cu_private.discord_bot where id = 1 and enabled) then
    select * into st from cu_private.crew_state where id = 1;
    select count(*) into n from public.crew_lfg where expires_at > now();
    want := case when n = 0 then st.name_off else replace(st.name_on, '{n}', n::text) end;
    if want is distinct from st.chan_name and (st.renamed_at is null or st.renamed_at < now() - interval '5 minutes') then
      r := cu_private.discord_api('PATCH', '/channels/' || h.channel_id, jsonb_build_object('name', want));
      if r is not null and r.status between 200 and 299 then
        update cu_private.crew_state set chan_name = want, renamed_at = now() where id = 1;
      elsif r is not null then
        raise warning 'crew rename %: %', r.status, left(r.content, 300);
      end if;
    end if;
  end if;
exception when others then
  raise warning 'crew_tick: %', sqlerrm;
end $$;
revoke all on function cu_private.crew_tick() from public, anon, authenticated;

-- planification (pg_cron) : toutes les 5 minutes
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('cu-crew-tick', '*/5 * * * *', 'select cu_private.crew_tick()');
exception when others then
  raise notice 'pg_cron indisponible (%). Active-le dans Supabase > Database > Extensions puis relance ce script.', sqlerrm;
end $$;

-- =====================================================================
-- À FAIRE TOI-MÊME (une seule fois) — ne colle jamais ces valeurs ailleurs que dans le SQL Editor
--
-- A) Webhook du salon crew (Discord > salon > Modifier > Intégrations > Webhooks > Nouveau > Copier l'URL) :
--    insert into cu_private.discord_hooks (key, url) values ('crew', 'COLLE_ICI_L_URL_DU_WEBHOOK')
--      on conflict (key) do update set url = excluded.url, enabled = true;
--    select cu_private.crew_board_sync();   -- publie le message tout de suite
--
-- B) (optionnel) Bot pour le compteur dans le nom du salon + les MP d'expiration :
--    insert into cu_private.discord_bot (id, token) values (1, 'COLLE_ICI_LE_JETON_DU_BOT')
--      on conflict (id) do update set token = excluded.token, enabled = true;
--    update cu_private.discord_hooks set channel_id = 'COLLE_ICI_L_ID_DU_SALON' where key = 'crew';
-- =====================================================================

-- =====================================================================
-- v2 · Le compteur du salon se met à jour tout de suite quand quelqu'un se met dispo / se coupe
-- (dans la limite Discord : 1 renommage toutes les 5 min ; sinon la tâche des 5 min rattrape)
-- =====================================================================
create or replace function cu_private.crew_rename()
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; st cu_private.crew_state; n int; want text; r extensions.http_response;
begin
  select * into h from cu_private.discord_hooks where key = 'crew' and enabled;
  if not found or h.channel_id is null then return; end if;
  if not exists (select 1 from cu_private.discord_bot where id = 1 and enabled) then return; end if;
  select * into st from cu_private.crew_state where id = 1 for update;
  select count(*) into n from public.crew_lfg where expires_at > now();
  want := case when n = 0 then st.name_off else replace(st.name_on, '{n}', n::text) end;
  if want is not distinct from st.chan_name then return; end if;
  if st.renamed_at is not null and st.renamed_at > now() - interval '5 minutes' then return; end if;
  r := cu_private.discord_api('PATCH', '/channels/' || h.channel_id, jsonb_build_object('name', want));
  if r is not null and r.status between 200 and 299 then
    update cu_private.crew_state set chan_name = want, renamed_at = now() where id = 1;
  elsif r is not null then
    raise warning 'crew rename %: %', r.status, left(r.content, 300);
  end if;
exception when others then
  raise warning 'crew_rename: %', sqlerrm;
end $$;
revoke all on function cu_private.crew_rename() from public, anon, authenticated;

create or replace function cu_private.crew_on_change()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  perform cu_private.crew_rename();
  return null;
end $$;
drop trigger if exists cu_crew_rename on public.crew_lfg;
create trigger cu_crew_rename after insert or update or delete on public.crew_lfg
  for each statement execute function cu_private.crew_on_change();
