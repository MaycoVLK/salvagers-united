-- =====================================================================
-- COURIERS UNITED · Jobs v2
-- 1) Quand un joueur accepte un job, un message arrive automatiquement dans la conversation
--    entre lui et l'auteur du job (avec la notification de messagerie habituelle).
-- 2) Chaque nouveau job est annoncé dans un salon Discord (webhook), avec la mention du rôle CREW ALERT.
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) ACCEPTER un job : + message automatique dans la messagerie
-- ---------------------------------------------------------------------
create or replace function public.job_accept(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid(); prev text; msg_id uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'job_not_found'; end if;
  if j.poster_id = me then raise exception 'own_job'; end if;
  if j.status <> 'open' then raise exception 'job_not_open'; end if;
  select status into prev from public.job_takers where job_id = p_job and taker_id = me;
  if prev is not null and prev <> 'abandoned' then raise exception 'already_taken'; end if;
  if j.taken >= j.slots then raise exception 'job_full'; end if;
  insert into public.job_takers (job_id, taker_id, status) values (p_job, me, 'accepted')
    on conflict (job_id, taker_id) do update set status = 'accepted', proof_url = null, proof_note = null, updated_at = now();
  update public.jobs set taken = taken + 1,
         status = case when taken + 1 >= slots then 'full' else 'open' end, updated_at = now()
   where id = p_job;
  perform public.cu_job_notify(j.poster_id, p_job);
  -- Message automatique « J'ai accepté ton job » (affiché comme une carte dans la messagerie).
  -- Protégé : si la messagerie refuse l'insertion, l'acceptation du job reste valable.
  begin
    insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, j.poster_id, '::job::' || jsonb_build_object('a', 'accept', 'id', j.id, 't', j.title, 'c', j.category, 'r', j.reward, 'p', j.is_pirate)::text)
    returning id into msg_id;
    insert into public.notifications (user_id, category, ref_id) values (j.poster_id, 'direct_message', msg_id);
  exception when others then null;
  end;
  return 'ok';
end $$;
grant execute on function public.job_accept(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2) ALERTE DISCORD à chaque nouveau job
-- ---------------------------------------------------------------------
create extension if not exists pg_net;

-- Réglages privés (jamais lisibles depuis le site : schéma non exposé, aucun droit pour anon/authenticated)
create schema if not exists cu_private;
revoke all on schema cu_private from public, anon, authenticated;
create table if not exists cu_private.discord_hooks (
  key      text primary key,
  url      text not null,
  role_id  text,            -- identifiant du rôle Discord à mentionner (ex : 123456789012345678)
  site_url text not null default 'https://couriers-united.space',
  enabled  boolean not null default true
);
revoke all on cu_private.discord_hooks from public, anon, authenticated;

create or replace function cu_private.job_discord_alert()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare h cu_private.discord_hooks; who text; cat text; mention text; emb jsonb; fields jsonb;
begin
  begin
    select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
    if not found then return new; end if;

    select coalesce(nullif(p.rsi_handle, ''), p.discord_username, 'Un joueur') into who from public.profiles p where p.id = new.poster_id;
    cat := case new.category
      when 'bounty' then '🎯 Prime / Bounty' when 'crew' then '👥 Équipage / Crew' when 'taxi' then '🚀 Taxi'
      when 'escort' then '🛡️ Escorte / Escort' when 'cargo' then '📦 Ravitaillement / Supply' when 'mining' then '💎 Minage / Mining'
      when 'salvage' then '🔧 Salvage' else '✳️ Autre / Other' end;
    mention := case when coalesce(h.role_id, '') <> '' then '<@&' || h.role_id || '>' else '@CREW ALERT' end;

    fields := jsonb_build_array(
      jsonb_build_object('name', 'Type', 'value', cat, 'inline', true),
      jsonb_build_object('name', 'Récompense / Reward', 'value', replace(to_char(new.reward, 'FM999,999,999,999'), ',', ' ') || ' aUEC' || case when new.slots > 1 then ' / joueur' else '' end, 'inline', true),
      jsonb_build_object('name', 'Places / Slots', 'value', new.slots::text, 'inline', true),
      jsonb_build_object('name', 'Système / System', 'value', case when coalesce(new.system, 'Any') = 'Any' then 'Partout / Anywhere' else new.system end
        || coalesce(' · ' || nullif(new.location, ''), ''), 'inline', true),
      jsonb_build_object('name', 'Nature', 'value', case when new.is_pirate then '☠️ Pirate' else '✅ Légal / Lawful' end, 'inline', true)
    );
    if new.category = 'bounty' and coalesce(new.target_handle, '') <> '' then
      fields := fields || jsonb_build_array(jsonb_build_object('name', 'Cible / Target', 'value', new.target_handle, 'inline', true));
    end if;

    emb := jsonb_build_object(
      'title', left(new.title, 240),
      'url', h.site_url || '/?job=' || new.id,
      'description', coalesce(left(new.description, 600), ''),
      'color', case when new.is_pirate then 16731469 else 16753722 end,
      'author', jsonb_build_object('name', 'Publié par ' || coalesce(who, 'un joueur')),
      'fields', fields,
      'footer', jsonb_build_object('text', 'Couriers United · Jobs'),
      'timestamp', to_char(new.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );
    if coalesce(new.photo_url, '') <> '' then emb := emb || jsonb_build_object('image', jsonb_build_object('url', new.photo_url)); end if;

    perform net.http_post(
      url := h.url,
      body := jsonb_build_object(
        'content', mention || ' Nouveau job sur le tableau ! · New job posted!',
        'embeds', jsonb_build_array(emb),
        'allowed_mentions', case when coalesce(h.role_id, '') <> '' then jsonb_build_object('roles', jsonb_build_array(h.role_id)) else jsonb_build_object('parse', '[]'::jsonb) end
      ),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  exception when others then
    raise warning 'job_discord_alert: %', sqlerrm;   -- l'alerte ne doit jamais empêcher la publication du job
  end;
  return new;
end $$;

drop trigger if exists cu_job_discord on public.jobs;
create trigger cu_job_discord after insert on public.jobs
  for each row execute function cu_private.job_discord_alert();

-- Le lien du webhook est un secret : il est enregistré ici, dans la base, et jamais dans le code du site.
-- Remplace <WEBHOOK_URL> par le lien du salon (et <ROLE_ID> par l'identifiant du rôle CREW ALERT, ou null).
-- insert into cu_private.discord_hooks (key, url, role_id) values ('jobs', '<WEBHOOK_URL>', '<ROLE_ID>')
--   on conflict (key) do update set url = excluded.url, role_id = excluded.role_id, enabled = true;
