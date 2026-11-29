-- =====================================================================
-- COURIERS UNITED · Jobs v5 : l'auteur peut MODIFIER son job / event déjà publié
-- Tout passe par la fonction job_update (contrôles côté serveur) ; la modification directe
-- de la table n'est plus permise (elle aurait permis de trafiquer les places prises).
-- L'annonce Discord est mise à jour automatiquement après chaque modification.
-- À lancer après Jobs v3 et v4. Ré-exécutable sans risque.
-- =====================================================================

-- plus de modification directe de la table jobs depuis le site
drop policy if exists cu_jobs_update on public.jobs;
revoke update on public.jobs from authenticated;

create or replace function public.job_update(
  p_job uuid, p_title text, p_description text, p_reward bigint, p_system text, p_location text,
  p_target text, p_pirate boolean, p_proof boolean, p_starts_at timestamptz, p_photo_url text, p_ships jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; s jsonb; old jsonb; out jsonb := '[]'::jsonb; seen text[] := '{}'; nxt int := 0; total int := 0;
        k text; nm text; n int; tk int; i int := 0;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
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
grant execute on function public.job_update(uuid, text, text, bigint, text, text, text, boolean, boolean, timestamptz, text, jsonb) to authenticated;

-- Discord : toute modification visible met l'annonce à jour
create or replace function cu_private.job_discord_update()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if coalesce(new.discord_msg_id, '') <> ''
     and (to_jsonb(new) - 'updated_at' - 'discord_msg_id') is distinct from (to_jsonb(old) - 'updated_at' - 'discord_msg_id') then
    perform cu_private.job_discord_sync(new.id);
  end if;
  return new;
end $$;
