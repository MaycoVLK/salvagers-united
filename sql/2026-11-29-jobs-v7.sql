-- =====================================================================
-- COURIERS UNITED · Jobs v7 : CO-ORGANISATEUR
-- L'auteur d'un event (ou d'une opération avec vaisseaux) peut nommer un co-organisateur.
-- Le co-organisateur peut modifier l'event, approuver / refuser les joueurs et marquer
-- l'event comme terminé. Seul l'auteur peut annuler l'event ou changer de co-organisateur.
-- Le co-organisateur apparaît sur le site et sur l'annonce Discord.
-- À lancer après Jobs v6. Ré-exécutable sans risque.
-- =====================================================================

alter table public.jobs add column if not exists cohost_id uuid references auth.users(id) on delete set null;

-- l'auteur ou le co-organisateur
create or replace function public.cu_job_can_manage(j public.jobs)
returns boolean language sql stable as $$ select auth.uid() is not null and (j.poster_id = auth.uid() or j.cohost_id = auth.uid()) $$;

-- le co-organisateur voit les joueurs inscrits (comme l'auteur)
drop policy if exists cu_job_takers_read on public.job_takers;
create policy cu_job_takers_read on public.job_takers for select to authenticated
  using (taker_id = auth.uid() or exists (select 1 from public.jobs j where j.id = job_id and (j.poster_id = auth.uid() or j.cohost_id = auth.uid())));

-- NOMMER / RETIRER le co-organisateur (auteur uniquement ; p_user = null pour retirer)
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
  update public.jobs set cohost_id = p_user, updated_at = now() where id = p_job;
  if p_user is not null and p_user is distinct from j.cohost_id then perform public.cu_job_notify(p_user, p_job); end if;
  return 'ok';
end $$;
grant execute on function public.job_set_cohost(uuid, uuid) to authenticated;

create or replace function public.job_accept(p_job uuid, p_ship text default null)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid(); prev text; msg_id uuid; sh jsonb;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found then raise exception 'job_not_found'; end if;
  -- l'organisateur peut prendre une place, seulement sur un job avec vaisseaux (event, flotte)
  if j.poster_id = me and j.ships is null then raise exception 'own_job'; end if;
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
  -- le co-organisateur est prévenu aussi
  if j.cohost_id is not null and j.cohost_id <> me then perform public.cu_job_notify(j.cohost_id, p_job); end if;
  if j.poster_id = me then return 'ok'; end if;   -- pas de notification ni de message à soi-même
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

create or replace function public.job_update(
  p_job uuid, p_title text, p_description text, p_reward bigint, p_system text, p_location text,
  p_target text, p_pirate boolean, p_proof boolean, p_starts_at timestamptz, p_photo_url text, p_ships jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; s jsonb; old jsonb; out jsonb := '[]'::jsonb; seen text[] := '{}'; nxt int := 0; total int := 0;
        k text; nm text; n int; tk int; i int := 0;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or not public.cu_job_can_manage(j) then raise exception 'not_poster'; end if;
  if j.status not in ('open','full') then raise exception 'already_closed'; end if;
  if char_length(coalesce(trim(p_title), '')) < 3 then raise exception 'bad_title'; end if;
  if j.category = 'event' and p_starts_at is null then raise exception 'event_needs_date'; end if;

  -- vaisseaux : on garde les places déjà prises, on peut renommer, agrandir, ajouter,
  -- et retirer un vaisseau seulement s'il est vide
  if j.ships is not null or (p_ships is not null and jsonb_typeof(p_ships) = 'array' and jsonb_array_length(p_ships) > 0
                             and j.category in ('event','mining','crew','salvage','taxi') and j.taken = 0) then
    select coalesce(max(substr(value->>'k', 2)::int), 0) into nxt from jsonb_array_elements(coalesce(j.ships, '[]'::jsonb));
    for s in select value from jsonb_array_elements(coalesce(p_ships, '[]'::jsonb)) loop
      exit when i >= 12;
      nm := left(trim(coalesce(s->>'name', '')), 40);
      n := least(greatest(coalesce(nullif(s->>'slots', '')::int, 1), 1), 50);
      k := nullif(s->>'k', '');
      select value into old from jsonb_array_elements(coalesce(j.ships, '[]'::jsonb)) where value->>'k' = k;
      if old is null then
        if nm = '' then continue; end if;
        nxt := nxt + 1; k := 's' || nxt; tk := 0;
      else
        tk := coalesce((old->>'taken')::int, 0);
        if nm = '' then nm := old->>'name'; end if;
        n := greatest(n, tk);                          -- jamais moins de places que de joueurs à bord
      end if;
      i := i + 1; seen := seen || k; total := total + n;
      out := out || jsonb_build_array(jsonb_build_object('k', k, 'name', nm, 'slots', n, 'taken', tk));
    end loop;
    -- un vaisseau retiré alors qu'il a de l'équipage : refus
    for s in select value from jsonb_array_elements(coalesce(j.ships, '[]'::jsonb)) loop
      if not (s->>'k' = any(seen)) and coalesce((s->>'taken')::int, 0) > 0 then raise exception 'ship_has_crew'; end if;
    end loop;
    if j.category = 'event' and jsonb_array_length(out) = 0 then raise exception 'event_needs_ship'; end if;
    if jsonb_array_length(out) = 0 then out := null; end if;
  else
    out := null;
  end if;

  update public.jobs set
    title = left(trim(p_title), 80),
    description = nullif(left(trim(coalesce(p_description, '')), 1200), ''),
    reward = greatest(0, least(coalesce(p_reward, 0), 10000000000)),
    system = case when p_system in ('Stanton','Pyro','Nyx','Any') then p_system else 'Any' end,
    location = nullif(left(trim(coalesce(p_location, '')), 80), ''),
    target_handle = case when category = 'bounty' then nullif(left(trim(coalesce(p_target, '')), 40), '') else null end,
    is_pirate = coalesce(p_pirate, false),
    proof_required = coalesce(p_proof, false),
    starts_at = p_starts_at,
    photo_url = nullif(left(coalesce(p_photo_url, ''), 500), ''),
    ships = out,
    slots = case when out is null then slots else least(greatest(total, 1), 200) end,
    status = case when out is null then status when taken >= least(greatest(total, 1), 200) then 'full' else 'open' end,
    updated_at = now()
  where id = p_job;
  return 'ok';
end $$;

create or replace function public.job_review(p_job uuid, p_taker uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; nvalid int; grp boolean;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or not public.cu_job_can_manage(j) then raise exception 'not_poster'; end if;
  if p_taker = auth.uid() then raise exception 'self_review'; end if;   -- on ne s'approuve pas soi-même
  grp := public.cu_job_is_group(j);
  update public.job_takers
     set status = case when not p_ok then 'rejected' when grp then 'approved' else 'validated' end, updated_at = now()
   where job_id = p_job and taker_id = p_taker and status in ('submitted','accepted');
  if not found then raise exception 'nothing_to_review'; end if;
  -- job classique : terminé automatiquement quand toutes les places sont validées (comme avant)
  if not grp then
    select count(*) into nvalid from public.job_takers where job_id = p_job and status = 'validated';
    if p_ok and nvalid >= j.slots then
      update public.jobs set status = 'completed', updated_at = now() where id = p_job;
    end if;
  end if;
  perform public.cu_job_notify(p_taker, p_job);
  if j.cohost_id is not null and auth.uid() = j.cohost_id then perform public.cu_job_notify(j.poster_id, p_job); end if;
  return 'ok';
end $$;

create or replace function public.job_set_status(p_job uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; t record;
begin
  if p_status not in ('cancelled','completed') then raise exception 'bad_status'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found or not public.cu_job_can_manage(j) then raise exception 'not_poster'; end if;
  -- annuler : réservé à l'auteur ; terminer : auteur ou co-organisateur
  if p_status = 'cancelled' and j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  if j.status in ('cancelled','completed') then raise exception 'already_closed'; end if;
  -- event terminé : les participants approuvés obtiennent leur mission réussie (sauf l'organisateur lui-même)
  if p_status = 'completed' and public.cu_job_is_group(j) then
    update public.job_takers set status = 'validated', updated_at = now()
     where job_id = p_job and status = 'approved' and taker_id <> j.poster_id;
  end if;
  update public.jobs set status = p_status, updated_at = now() where id = p_job;
  if j.cohost_id is not null and auth.uid() = j.cohost_id then perform public.cu_job_notify(j.poster_id, p_job); end if;
  for t in select taker_id from public.job_takers where job_id = p_job and taker_id <> j.poster_id
            and status in ('accepted','submitted','rejected','approved','validated') loop
    perform public.cu_job_notify(t.taker_id, p_job);
  end loop;
  return 'ok';
end $$;

-- DISCORD : le co-organisateur apparaît à côté de l'auteur
create or replace function cu_private.job_discord_host(j public.jobs)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select coalesce(nullif(p.rsi_handle, ''), p.discord_username) from public.profiles p where p.id = j.poster_id), 'A player')
      || coalesce(' & ' || (select coalesce(nullif(p.rsi_handle, ''), p.discord_username) from public.profiles p where p.id = j.cohost_id), '')
$$;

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
