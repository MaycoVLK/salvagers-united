-- =====================================================================
-- COURIERS UNITED · Annonces Discord des jobs : récupérer les messages « orphelins »
-- Cause trouvée : quand Discord répond trop lentement à la PUBLICATION d'un job, le message
-- arrive bien dans le salon mais le site ne reçoit pas son identifiant (discord_msg_id vide).
-- Sans identifiant, plus aucune mise à jour n'était possible (places, équipage, statut).
-- Correctif :
--   - si l'identifiant manque, le site le retrouve dans le salon grâce au bot
--     (il cherche le message dont le lien pointe vers ce job), puis met l'annonce à jour ;
--   - s'il ne le trouve pas (bot absent du salon, message supprimé), il republie l'annonce ;
--   - les jobs ouverts concernés sont réparés tout de suite.
-- À lancer APRÈS 2026-11-30-jobs-discord-fiable.sql. Ré-exécutable sans risque.
-- Le bot doit pouvoir lire le salon des jobs (Voir le salon + Voir les anciens messages).
-- =====================================================================

-- retrouve le message Discord d'un job (lien « ?job=<id> » dans l'annonce)
create or replace function cu_private.job_discord_find(p_job uuid)
returns text language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; r extensions.http_response; cid text; m jsonb;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return null; end if;
  -- le webhook connaît son salon
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000'); exception when others then null; end;
  r := extensions.http(('GET', h.url, array[]::extensions.http_header[], null, null)::extensions.http_request);
  if r.status not between 200 and 299 then return null; end if;
  cid := (r.content::jsonb)->>'channel_id';
  if cid is null then return null; end if;
  r := cu_private.discord_api('GET', '/channels/' || cid || '/messages?limit=100');
  if r is null or r.status not between 200 and 299 then
    if r is not null then raise warning 'job_discord_find %: %', r.status, left(r.content, 200); end if;
    return null;
  end if;
  for m in select value from jsonb_array_elements(r.content::jsonb) loop
    if coalesce(m->'embeds'->0->>'url', '') like '%?job=' || p_job::text then return m->>'id'; end if;
  end loop;
  return null;
exception when others then
  raise warning 'job_discord_find: %', sqlerrm;
  return null;
end $$;
revoke all on function cu_private.job_discord_find(uuid) from public, anon, authenticated;

create or replace function cu_private.job_discord_sync(p_job uuid)
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; j public.jobs; body jsonb; r extensions.http_response; mid text; ok boolean := false; wait_s numeric;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return; end if;
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
  -- identifiant perdu (publication trop lente) : on retrouve le message déjà posté avant d'en publier un autre
  if coalesce(j.discord_msg_id, '') = '' and j.created_at < now() - interval '20 seconds' then
    mid := cu_private.job_discord_find(p_job);
    if mid is not null then
      update public.jobs set discord_msg_id = mid where id = p_job;
      j.discord_msg_id := mid;
    elsif j.status not in ('open', 'full') then
      return;   -- job terminé ou annulé et message introuvable : inutile de republier
    end if;
  end if;
  body := cu_private.job_discord_payload(j, h);
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '10000'); exception when others then null; end;
  begin
    if coalesce(j.discord_msg_id, '') = '' then
      r := extensions.http(('POST', h.url || '?wait=true', array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
      if r.status between 200 and 299 then
        mid := (r.content::jsonb)->>'id';
        if mid is not null then update public.jobs set discord_msg_id = mid where id = p_job; end if;
        ok := true;
      else
        raise warning 'discord post %: %', r.status, left(r.content, 300);
      end if;
    else
      r := extensions.http(('PATCH', h.url || '/messages/' || j.discord_msg_id, array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
      if r.status between 200 and 299 then ok := true;
      elsif r.status = 404 then ok := true;   -- message supprimé à la main sur Discord : on n'insiste pas
      else raise warning 'discord edit %: %', r.status, left(r.content, 300); end if;
    end if;
  exception when others then
    raise warning 'job_discord_sync http: %', sqlerrm;
  end;
  if ok then
    delete from cu_private.job_discord_retry where job_id = p_job;
  else
    -- modification ratée, OU publication sans réponse (le message est peut-être arrivé : on le cherchera au prochain essai)
    begin wait_s := coalesce(((r.content::jsonb)->>'retry_after')::numeric, 0); exception when others then wait_s := 0; end;
    insert into cu_private.job_discord_retry (job_id, tries, next_at)
    values (p_job, 0, now() + make_interval(secs => greatest(30, ceil(wait_s))))
    on conflict (job_id) do update set next_at = excluded.next_at;
  end if;
exception when others then
  raise warning 'job_discord_sync: %', sqlerrm;
end $$;
revoke all on function cu_private.job_discord_sync(uuid) from public, anon, authenticated;

-- une modification d'un job sans identifiant Discord déclenche aussi la synchro (donc la récupération)
create or replace function cu_private.job_discord_update()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if (to_jsonb(new) - 'updated_at' - 'discord_msg_id') is distinct from (to_jsonb(old) - 'updated_at' - 'discord_msg_id')
     and (coalesce(new.discord_msg_id, '') <> '' or new.status in ('open', 'full')) then
    perform cu_private.job_discord_sync(new.id);
  end if;
  return new;
end $$;

-- réparation immédiate : jobs ouverts des 7 derniers jours sans identifiant Discord
do $$
declare x record;
begin
  for x in select id from public.jobs
            where coalesce(discord_msg_id, '') = '' and status in ('open','full') and created_at > now() - interval '7 days'
            order by created_at desc limit 10 loop
    perform cu_private.job_discord_sync(x.id);
    perform pg_sleep(0.5);
  end loop;
end $$;

-- contrôle
select title, status, taken, slots, discord_msg_id, created_at
  from public.jobs order by created_at desc limit 5;
