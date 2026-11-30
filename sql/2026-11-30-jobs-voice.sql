-- =====================================================================
-- COURIERS UNITED · Langue parlée en vocal sur les jobs / events
-- Français, anglais ou les deux : affichée sur le site, dans l'overlay et sur Discord.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

alter table public.jobs add column if not exists voice_lang text;
alter table public.jobs drop constraint if exists jobs_voice_lang_chk;
alter table public.jobs add constraint jobs_voice_lang_chk check (voice_lang is null or voice_lang in ('fr','en','both'));

-- modifier la langue d'un job existant (organisateur ou co-organisateur)
create or replace function public.job_set_voice(p_job uuid, p_lang text)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'job_not_found'; end if;
  if me <> j.poster_id and me is distinct from j.cohost_id then raise exception 'not_allowed'; end if;
  if p_lang is not null and p_lang not in ('fr','en','both') then raise exception 'bad_lang'; end if;
  update public.jobs set voice_lang = p_lang, updated_at = now() where id = p_job;
  return 'ok';
end $$;
revoke all on function public.job_set_voice(uuid, text) from public, anon;
grant execute on function public.job_set_voice(uuid, text) to authenticated;

-- l'annonce Discord affiche la langue (champ « Voice »)
create or replace function cu_private.job_discord_payload(j public.jobs, h cu_private.discord_hooks)
returns jsonb language plpgsql stable security definer set search_path = public, cu_private as $$
declare who text; cat text; head text; emb jsonb; fields jsonb; s jsonb; crew text; lines text; ts bigint; col int; ttl text; fleet boolean;
begin
  who := cu_private.job_discord_host(j);
  fleet := j.category in ('event','mining','crew','salvage','taxi');
  cat := case j.category
    when 'bounty' then '🎯 Bounty' when 'crew' then '👥 Crew' when 'taxi' then '🚀 Taxi' when 'escort' then '🛡️ Escort'
    when 'cargo' then '📦 Supply' when 'mining' then '💎 Mining' when 'salvage' then '🔧 Salvage' when 'event' then '📅 Event' else '✳️ Other' end;
  head := case j.category
    when 'event' then '📅 New event!' when 'mining' then '💎 Mining op recruiting!' when 'crew' then '👥 Crew wanted!'
    when 'salvage' then '🔧 Salvage op recruiting!' when 'taxi' then '🚀 Taxi run, seats available!' else 'New job on the board!' end;
  ts := case when j.starts_at is null then null else extract(epoch from j.starts_at)::bigint end;

  fields := '[]'::jsonb;
  if ts is not null then
    fields := fields || jsonb_build_array(jsonb_build_object('name', 'When', 'value', '<t:' || ts || ':F> (<t:' || ts || ':R>)', 'inline', false));
  end if;
  fields := fields || jsonb_build_array(jsonb_build_object('name', 'Type', 'value', cat, 'inline', true));
  if j.reward > 0 then
    fields := fields || jsonb_build_array(jsonb_build_object('name', 'Reward', 'value', to_char(j.reward, 'FM999,999,999,999') || ' aUEC' || case when j.slots > 1 then ' / player' else '' end, 'inline', true));
  end if;
  fields := fields || jsonb_build_array(
    jsonb_build_object('name', case when fleet then 'Crew' else 'Slots' end, 'value', j.taken || ' / ' || j.slots || case when j.taken >= j.slots then ' · FULL' else '' end, 'inline', true),
    jsonb_build_object('name', case when j.category = 'event' then 'Where' else 'System' end, 'value',
      case when coalesce(j.system, 'Any') = 'Any' then 'Anywhere' else j.system end || coalesce(' · ' || nullif(j.location, ''), ''), 'inline', true),
    jsonb_build_object('name', 'Legality', 'value', case when j.is_pirate then '☠️ Pirate' else '✅ Lawful' end, 'inline', true));
  if coalesce(to_jsonb(j)->>'voice_lang', '') <> '' then
    fields := fields || jsonb_build_array(jsonb_build_object('name', 'Voice', 'value',
      case to_jsonb(j)->>'voice_lang' when 'fr' then '🇫🇷 French' when 'en' then '🇬🇧 English' else '🇫🇷 French + 🇬🇧 English' end, 'inline', true));
  end if;
  if j.category = 'bounty' and coalesce(j.target_handle, '') <> '' then
    fields := fields || jsonb_build_array(jsonb_build_object('name', 'Target', 'value', j.target_handle, 'inline', true));
  end if;

  -- un bloc par vaisseau : places prises / total, puis l'équipage et les places libres
  if j.ships is not null then
    for s in select value from jsonb_array_elements(j.ships) loop
      select string_agg('• ' || r.handle, E'\n') into crew from public.job_roster(j.id) r where r.ship_key = s->>'k';
      lines := coalesce(crew, '');
      if coalesce((s->>'taken')::int, 0) < (s->>'slots')::int then
        lines := lines || case when lines = '' then '' else E'\n' end ||
          case when (s->>'slots')::int - coalesce((s->>'taken')::int, 0) <= 3
               then repeat(E'◦ *open seat*\n', (s->>'slots')::int - coalesce((s->>'taken')::int, 0))
               else '◦ *' || ((s->>'slots')::int - coalesce((s->>'taken')::int, 0)) || ' open seats*' end;
      end if;
      fields := fields || jsonb_build_array(jsonb_build_object(
        'name', '🚀 ' || (s->>'name') || ' · ' || coalesce((s->>'taken')::int, 0) || '/' || (s->>'slots'),
        'value', left(coalesce(nullif(rtrim(lines, E'\n'), ''), '—'), 1000), 'inline', true));
    end loop;
  end if;

  col := case when j.status = 'cancelled' then 6316128 when j.status = 'completed' then 4033087
              when j.is_pirate then 16731469 when j.category = 'event' then 8038399 when j.taken >= j.slots then 4033087 else 16753722 end;
  ttl := case when j.status = 'cancelled' then '❌ CANCELLED · ' when j.status = 'completed' then '✅ COMPLETED · '
              when j.taken >= j.slots then '🔒 FULL · ' else '' end || case when j.category = 'event' then 'EVENT · ' else '' end || j.title;

  emb := jsonb_build_object(
    'title', left(ttl, 250),
    'url', h.site_url || '/?job=' || j.id,
    'description', coalesce(left(j.description, 1500), '') || case when j.status in ('open','full') then E'\n\n[Join on Couriers United](' || h.site_url || '/?job=' || j.id || ')' else '' end,
    'color', col,
    'author', jsonb_build_object('name', case when j.category = 'event' or j.ships is not null then 'Hosted by ' else 'Posted by ' end || coalesce(who, 'a player')),
    'fields', fields,
    'footer', jsonb_build_object('text', 'Couriers United · Jobs · Updated live'),
    'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  if coalesce(j.photo_url, '') <> '' then emb := emb || jsonb_build_object('image', jsonb_build_object('url', j.photo_url)); end if;

  return jsonb_build_object(
    'content', case when coalesce(h.role_id, '') <> '' then '<@&' || h.role_id || '>' else '@CREW ALERT' end || ' ' || head,
    'embeds', jsonb_build_array(emb),
    'allowed_mentions', case when coalesce(h.role_id, '') <> '' then jsonb_build_object('roles', jsonb_build_array(h.role_id)) else jsonb_build_object('parse', '[]'::jsonb) end);
end $$;
revoke all on function cu_private.job_discord_payload(public.jobs, cu_private.discord_hooks) from public, anon, authenticated;
