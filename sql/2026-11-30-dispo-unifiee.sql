-- =====================================================================
-- COURIERS UNITED · Un seul bouton « Dispo » : crewman OU coursier
-- - crew_lfg garde UNE ligne par joueur, avec deux cases : as_crew / as_courier ;
-- - la dispo coursier (profiles.available_for_delivery) suit maintenant la même minuterie
--   (1 à 4 h) : elle se coupe toute seule, comme la dispo crew (plus de coursier « dispo » parti dormir) ;
-- - le salon Discord crew-available et son compteur ne comptent que les crewmen.
-- À lancer APRÈS 2026-11-30-crew-available.sql. Ré-exécutable sans risque.
-- =====================================================================

alter table public.crew_lfg add column if not exists as_crew    boolean not null default true;
alter table public.crew_lfg add column if not exists as_courier boolean not null default false;

-- ---------------------------------------------------------------------
-- 1. Se mettre dispo / prolonger / couper
-- ---------------------------------------------------------------------
drop function if exists public.crew_set(boolean, int, text[], text, text);
create or replace function public.crew_set(p_on boolean, p_hours int default 3, p_roles text[] default '{}',
                                           p_system text default 'Any', p_note text default null,
                                           p_crew boolean default true, p_courier boolean default false)
returns public.crew_lfg language plpgsql security definer set search_path = public, cu_private as $$
declare uid uuid := auth.uid(); h int; r text[]; row public.crew_lfg; can_courier boolean; c_on boolean; k_on boolean;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select coalesce(p.is_courier, false) or coalesce(p.role, '') = 'admin' into can_courier from public.profiles p where p.id = uid;
  c_on := coalesce(p_crew, true);
  k_on := coalesce(p_courier, false) and coalesce(can_courier, false);
  if k_on then c_on := false; end if;   -- soit crewman, soit coursier : jamais les deux
  if not p_on or not (c_on or k_on) then
    delete from public.crew_lfg where user_id = uid;
    update public.profiles set available_for_delivery = false where id = uid and available_for_delivery;
    perform cu_private.crew_board_sync();
    return null;
  end if;
  h := least(4, greatest(1, coalesce(p_hours, 3)));
  select coalesce(array_agg(distinct x), '{}') into r from unnest(coalesce(p_roles, '{}')) x
   where x in ('pilot','gunner','engineer','medic','mining','salvage','cargo','fighter','fps');
  r := r[1:6];
  insert into public.crew_lfg as c (user_id, roles, note, system, hours, started_at, expires_at, as_crew, as_courier)
  values (uid, r, nullif(left(trim(coalesce(p_note, '')), 80), ''),
          case when p_system in ('Stanton','Pyro','Nyx') then p_system else 'Any' end, h, now(), now() + make_interval(hours => h), c_on, k_on)
  on conflict (user_id) do update set
    roles = excluded.roles, note = excluded.note, system = excluded.system, hours = excluded.hours,
    started_at = case when c.expires_at > now() then c.started_at else now() end,
    expires_at = excluded.expires_at, as_crew = excluded.as_crew, as_courier = excluded.as_courier
  returning * into row;
  update public.profiles set available_for_delivery = k_on where id = uid and available_for_delivery is distinct from k_on;
  perform cu_private.crew_board_sync();
  return row;
end $$;
revoke all on function public.crew_set(boolean, int, text[], text, text, boolean, boolean) from public, anon;
grant execute on function public.crew_set(boolean, int, text[], text, text, boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Le message Discord du salon crew : crewmen uniquement
-- ---------------------------------------------------------------------
create or replace function cu_private.crew_board_payload(h cu_private.discord_hooks)
returns jsonb language plpgsql security definer set search_path = public, cu_private as $$
declare n int; lines text; emb jsonb;
begin
  select count(*) into n from public.crew_lfg where expires_at > now() and as_crew;
  select string_agg(line, E'\n') into lines from (
    select '🟢 **' || coalesce(nullif(p.rsi_handle, ''), p.discord_username, 'Player') || '**'
        || coalesce(' · ' || nullif(array_to_string(array(select
             case x when 'pilot' then 'Pilot' when 'gunner' then 'Gunner' when 'engineer' then 'Engineer'
                    when 'medic' then 'Medic' when 'mining' then 'Mining' when 'salvage' then 'Salvage'
                    when 'cargo' then 'Cargo' when 'fighter' then 'Fighter' when 'fps' then 'FPS' else x end
             from unnest(c.roles) x), ', '), ''), '')
        || ' · ' || case when c.system = 'Any' then 'Any system' else c.system end
        || case when c.as_courier then ' · also courier' else '' end
        || ' · until <t:' || extract(epoch from c.expires_at)::bigint || ':t>'
        || coalesce(E'\n   *' || replace(replace(c.note, '*', ''), '_', ' ') || '*', '') as line
      from public.crew_lfg c join public.profiles p on p.id = c.user_id
     where c.expires_at > now() and c.as_crew
     order by c.started_at
     limit 25) z;
  emb := jsonb_build_object(
    'title', case when n = 0 then 'No crew available right now' when n = 1 then '1 player available for crew' else n || ' players available for crew' end,
    'url', h.site_url || '/?crew',
    'description', case when n = 0
      then 'Looking for a crew? Hit **Available** on the website (Jobs) or in the in-game overlay, pick **Crewman**, and you will show up here.'
      else left(lines, 3800) || case when n > 25 then E'\n…and ' || (n - 25) || ' more on the website.' else '' end
             || E'\n\nNeed crew? Message them on the website, or turn yours on in **Jobs**.' end,
    'color', case when n = 0 then 5592405 else 4448398 end,
    'footer', jsonb_build_object('text', 'Couriers United · Crew board · updates live'),
    'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
  return jsonb_build_object('content', '', 'embeds', jsonb_build_array(emb), 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb));
end $$;

create or replace function cu_private.crew_rename()
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; st cu_private.crew_state; n int; want text; r extensions.http_response;
begin
  select * into h from cu_private.discord_hooks where key = 'crew' and enabled;
  if not found or h.channel_id is null then return; end if;
  if not exists (select 1 from cu_private.discord_bot where id = 1 and enabled) then return; end if;
  select * into st from cu_private.crew_state where id = 1 for update;
  select count(*) into n from public.crew_lfg where expires_at > now() and as_crew;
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

-- ---------------------------------------------------------------------
-- 3. Toutes les 5 minutes : expirations (crew ET coursier), rappel, compteur du salon
-- ---------------------------------------------------------------------
create or replace function cu_private.crew_tick()
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare
  x record; h cu_private.discord_hooks; r extensions.http_response;
  did text; dm text; what text; site text := 'https://www.couriers-united.space'; expired int := 0;
begin
  select * into h from cu_private.discord_hooks where key = 'crew' and enabled;
  if found then site := regexp_replace(h.site_url, '://(couriers-united)', '://www.\1'); end if;

  for x in delete from public.crew_lfg where expires_at <= now() returning user_id, hours, as_crew, as_courier loop
    expired := expired + 1;
    begin
      insert into public.notifications (user_id, category, ref_id) values (x.user_id, 'crew_expired', null);
    exception when others then raise warning 'crew notif: %', sqlerrm; end;
    what := case when x.as_crew and x.as_courier then 'crew + courier availability'
                 when x.as_courier then 'courier availability' else 'crew availability' end;
    begin
      select coalesce(i.identity_data->>'sub', i.provider_id) into did
        from auth.identities i where i.user_id = x.user_id and i.provider = 'discord' limit 1;
      if did is not null then
        r := cu_private.discord_api('POST', '/users/@me/channels', jsonb_build_object('recipient_id', did));
        if r is not null and r.status between 200 and 299 then
          dm := (r.content::jsonb)->>'id';
          perform cu_private.discord_api('POST', '/channels/' || dm || '/messages', jsonb_build_object(
            'content', '⏱️ Your **' || what || '** on Couriers United has expired after ' || x.hours || 'h.' || E'\n'
                    || 'Still playing? Turn it back on in one click: ' || site || '/?crew=on'));
        end if;
      end if;
    exception when others then raise warning 'crew dm: %', sqlerrm; end;
  end loop;

  -- un coursier n'est « dispo pour livrer » que s'il a une dispo coursier active
  update public.profiles p set available_for_delivery = false
   where p.available_for_delivery
     and not exists (select 1 from public.crew_lfg c where c.user_id = p.id and c.as_courier and c.expires_at > now());

  if expired > 0 then perform cu_private.crew_board_sync(); end if;
  perform cu_private.crew_rename();
exception when others then
  raise warning 'crew_tick: %', sqlerrm;
end $$;
revoke all on function cu_private.crew_tick() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Bascule : les coursiers restés « dispo » avec l'ancien bouton (sans minuterie) repassent à off.
--    Ils se remettent dispo en un clic avec le nouveau bouton.
-- ---------------------------------------------------------------------
update public.profiles p set available_for_delivery = false
 where p.available_for_delivery
   and not exists (select 1 from public.crew_lfg c where c.user_id = p.id and c.as_courier and c.expires_at > now());
-- anciennes dispo « les deux » : on garde coursier
update public.crew_lfg set as_crew = false where as_crew and as_courier;
select cu_private.crew_board_sync();
