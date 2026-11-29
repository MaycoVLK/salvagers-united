-- =====================================================================
-- COURIERS UNITED · Jobs v3 : EVENTS et opérations de flotte
-- - Nouvelle catégorie « event ».
-- - Pour Event, Mining, Crew, Salvage et Taxi : une date/heure et une liste de vaisseaux,
--   chacun avec son nombre de places. Un joueur rejoint UN vaisseau.
-- - Discord : l'annonce est postée une seule fois puis MODIFIÉE à chaque place prise ou libérée
--   (extension « http », qui sait faire les requêtes PATCH ; pg_net ne le sait pas).
-- À lancer une fois dans Supabase > SQL Editor, après Jobs v1 et v2. Ré-exécutable sans risque.
-- =====================================================================

create extension if not exists http with schema extensions;

-- ---------------------------------------------------------------------
-- 1) Colonnes
-- ---------------------------------------------------------------------
alter table public.jobs drop constraint if exists jobs_category_check;
alter table public.jobs add constraint jobs_category_check
  check (category in ('bounty','crew','taxi','escort','cargo','mining','salvage','event','other'));
alter table public.jobs drop constraint if exists jobs_slots_check;
alter table public.jobs add constraint jobs_slots_check check (slots between 1 and 200);
alter table public.jobs add column if not exists starts_at timestamptz;
alter table public.jobs add column if not exists ships jsonb;            -- [{ "k":"s1", "name":"Carrack", "slots":4, "taken":0 }]
alter table public.jobs add column if not exists discord_msg_id text;   -- message Discord à mettre à jour
alter table public.job_takers add column if not exists ship_key text;

-- Nettoie la liste des vaisseaux à la publication : 12 vaisseaux max, 1 à 50 places chacun,
-- places prises à 0, et le nombre total de places du job = la somme des places des vaisseaux.
create or replace function public.cu_job_ships_clean()
returns trigger language plpgsql as $$
declare s jsonb; out jsonb := '[]'::jsonb; i int := 0; total int := 0; n int; nm text;
begin
  if new.ships is null or jsonb_typeof(new.ships) <> 'array' or jsonb_array_length(new.ships) = 0 then
    new.ships := null; return new;
  end if;
  if new.category not in ('event','mining','crew','salvage','taxi') then new.ships := null; return new; end if;
  for s in select value from jsonb_array_elements(new.ships) loop
    exit when i >= 12;
    nm := left(trim(coalesce(s->>'name', '')), 40);
    n := least(greatest(coalesce(nullif(s->>'slots', '')::int, 1), 1), 50);
    if nm = '' then continue; end if;
    i := i + 1;
    total := total + n;
    out := out || jsonb_build_array(jsonb_build_object('k', 's' || i, 'name', nm, 'slots', n, 'taken', 0));
  end loop;
  if i = 0 then new.ships := null; return new; end if;
  new.ships := out;
  new.slots := least(total, 200);
  return new;
end $$;
drop trigger if exists cu_job_ships_clean on public.jobs;
create trigger cu_job_ships_clean before insert on public.jobs for each row execute function public.cu_job_ships_clean();

-- +1 / -1 sur les places prises d'un vaisseau
create or replace function public.cu_job_ship_add(p_ships jsonb, p_key text, p_delta int)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(case when e.s->>'k' = p_key
           then jsonb_set(e.s, '{taken}', to_jsonb(greatest(coalesce((e.s->>'taken')::int, 0) + p_delta, 0)))
           else e.s end order by e.ord), '[]'::jsonb)
  from jsonb_array_elements(p_ships) with ordinality as e(s, ord)
$$;

-- ---------------------------------------------------------------------
-- 2) ACCEPTER un job (avec choix du vaisseau) — remplace la version v2
-- ---------------------------------------------------------------------
drop function if exists public.job_accept(uuid);
create or replace function public.job_accept(p_job uuid, p_ship text default null)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid(); prev text; msg_id uuid; sh jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'job_not_found'; end if;
  if j.poster_id = me then raise exception 'own_job'; end if;
  if j.status <> 'open' then raise exception 'job_not_open'; end if;
  select status into prev from public.job_takers where job_id = p_job and taker_id = me;
  if prev is not null and prev <> 'abandoned' then raise exception 'already_taken'; end if;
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
grant execute on function public.job_accept(uuid, text) to authenticated;

-- ABANDONNER : libère aussi la place sur le vaisseau
create or replace function public.job_abandon(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; sk text; j public.jobs;
begin
  select status, ship_key into st, sk from public.job_takers where job_id = p_job and taker_id = me for update;
  if st is null or st not in ('accepted','rejected','submitted') then raise exception 'not_taker'; end if;
  update public.job_takers set status = 'abandoned', updated_at = now() where job_id = p_job and taker_id = me;
  update public.jobs set taken = greatest(taken - 1, 0),
         ships = case when sk is null or ships is null then ships else public.cu_job_ship_add(ships, sk, -1) end,
         status = case when status = 'full' then 'open' else status end, updated_at = now()
   where id = p_job returning * into j;
  perform public.cu_job_notify(j.poster_id, p_job);
  return 'ok';
end $$;
grant execute on function public.job_abandon(uuid) to authenticated;

-- Équipage visible par tous (pseudo + vaisseau) : c'est déjà public sur Discord
create or replace function public.job_roster(p_job uuid)
returns table (ship_key text, handle text, status text)
language sql stable security definer set search_path = public as $$
  select t.ship_key, coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), t.status
    from public.job_takers t left join public.profiles p on p.id = t.taker_id
   where t.job_id = p_job and t.status in ('accepted','submitted','validated')
   order by t.created_at
$$;
grant execute on function public.job_roster(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3) DISCORD : une annonce par job, modifiée à chaque changement
-- ---------------------------------------------------------------------
create or replace function cu_private.job_discord_payload(j public.jobs, h cu_private.discord_hooks)
returns jsonb language plpgsql stable security definer set search_path = public, cu_private as $$
declare who text; cat text; head text; emb jsonb; fields jsonb; s jsonb; crew text; lines text; ts bigint; col int; ttl text; fleet boolean;
begin
  select coalesce(nullif(p.rsi_handle, ''), p.discord_username, 'A player') into who from public.profiles p where p.id = j.poster_id;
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
    'author', jsonb_build_object('name', 'Posted by ' || coalesce(who, 'a player')),
    'fields', fields,
    'footer', jsonb_build_object('text', 'Couriers United · Jobs · Updated live'),
    'timestamp', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  if coalesce(j.photo_url, '') <> '' then emb := emb || jsonb_build_object('image', jsonb_build_object('url', j.photo_url)); end if;

  return jsonb_build_object(
    'content', case when coalesce(h.role_id, '') <> '' then '<@&' || h.role_id || '>' else '@CREW ALERT' end || ' ' || head,
    'embeds', jsonb_build_array(emb),
    'allowed_mentions', case when coalesce(h.role_id, '') <> '' then jsonb_build_object('roles', jsonb_build_array(h.role_id)) else jsonb_build_object('parse', '[]'::jsonb) end);
end $$;

-- Publie (1re fois) ou modifie l'annonce Discord d'un job
create or replace function cu_private.job_discord_sync(p_job uuid)
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; j public.jobs; body jsonb; r extensions.http_response; mid text;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return; end if;
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
  body := cu_private.job_discord_payload(j, h);
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '4000'); exception when others then null; end;
  if coalesce(j.discord_msg_id, '') = '' then
    r := extensions.http(('POST', h.url || '?wait=true', array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
    if r.status between 200 and 299 then
      mid := (r.content::jsonb)->>'id';
      if mid is not null then update public.jobs set discord_msg_id = mid where id = p_job; end if;
    else
      raise warning 'discord post %: %', r.status, left(r.content, 300);
    end if;
  else
    r := extensions.http(('PATCH', h.url || '/messages/' || j.discord_msg_id, array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
    if r.status not between 200 and 299 then raise warning 'discord edit %: %', r.status, left(r.content, 300); end if;
  end if;
exception when others then
  raise warning 'job_discord_sync: %', sqlerrm;   -- Discord ne doit jamais bloquer le site
end $$;

-- Nouveau job : publication
create or replace function cu_private.job_discord_alert()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  perform cu_private.job_discord_sync(new.id);
  return new;
end $$;

-- Place prise / libérée, job complet, annulé ou terminé : mise à jour du message
create or replace function cu_private.job_discord_update()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if coalesce(new.discord_msg_id, '') <> '' and (new.taken is distinct from old.taken or new.status is distinct from old.status
     or new.ships is distinct from old.ships or new.title is distinct from old.title or new.description is distinct from old.description
     or new.starts_at is distinct from old.starts_at) then
    perform cu_private.job_discord_sync(new.id);
  end if;
  return new;
end $$;

drop trigger if exists cu_job_discord on public.jobs;
create trigger cu_job_discord after insert on public.jobs
  for each row execute function cu_private.job_discord_alert();
drop trigger if exists cu_job_discord_upd on public.jobs;
create trigger cu_job_discord_upd after update on public.jobs
  for each row execute function cu_private.job_discord_update();

revoke all on function cu_private.job_discord_sync(uuid) from public, anon, authenticated;
revoke all on function cu_private.job_discord_payload(public.jobs, cu_private.discord_hooks) from public, anon, authenticated;
