-- =====================================================================
-- COURIERS UNITED · Discord : un job ou un event TERMINÉ disparaît aussi du salon
-- (avant : seuls les jobs annulés étaient retirés ; les terminés restaient affichés « completed »).
-- + nettoyage : les annonces des jobs déjà terminés sont retirées maintenant.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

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
  -- job annulé OU terminé : on retire l'annonce du salon (évite le flood)
  if j.status in ('cancelled', 'completed') then
    if coalesce(j.discord_msg_id, '') <> '' then
      perform cu_private.discord_webhook_delete(h.url, j.discord_msg_id);
      update public.jobs set discord_msg_id = null where id = p_job;
    end if;
    delete from cu_private.job_discord_retry where job_id = p_job;
    return;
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

-- nettoyage des annonces de jobs déjà terminés encore présentes dans le salon
do $$
declare r record;
begin
  for r in select id from public.jobs where status = 'completed' and coalesce(discord_msg_id, '') <> '' loop
    perform cu_private.job_discord_sync(r.id);
  end loop;
end $$;
