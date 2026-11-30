-- =====================================================================
-- COURIERS UNITED · Annonces Discord des jobs : plus de message « figé »
-- Problème : à la création d'un job, le site enchaîne très vite plusieurs appels à Discord
-- (publication, puis la place de l'organisateur, puis la photo…). Si Discord répond lentement
-- ou limite le débit (erreur 429), la mise à jour était perdue et le message restait faux
-- (ex. la place de l'organisateur n'apparaissait pas).
-- Correctif :
--   1. délai d'attente de Discord passé de 4 s à 10 s ;
--   2. toute mise à jour qui échoue est mise en file d'attente et rejouée chaque minute (5 essais) ;
--   3. les jobs ouverts créés ou modifiés dans la dernière heure sont resynchronisés une fois maintenant.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create table if not exists cu_private.job_discord_retry (
  job_id  uuid primary key references public.jobs(id) on delete cascade,
  tries   int not null default 0,
  next_at timestamptz not null default now()
);

create or replace function cu_private.job_discord_sync(p_job uuid)
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; j public.jobs; body jsonb; r extensions.http_response; mid text; ok boolean := false; wait_s numeric;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return; end if;
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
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
  elsif coalesce(j.discord_msg_id, '') <> '' then
    -- on ne rejoue que les MODIFICATIONS : une publication en échec pourrait déjà être arrivée sur Discord (doublon)
    begin wait_s := coalesce(((r.content::jsonb)->>'retry_after')::numeric, 0); exception when others then wait_s := 0; end;
    insert into cu_private.job_discord_retry (job_id, tries, next_at)
    values (p_job, 0, now() + make_interval(secs => greatest(20, ceil(wait_s))))
    on conflict (job_id) do update set next_at = excluded.next_at;
  end if;
exception when others then
  raise warning 'job_discord_sync: %', sqlerrm;   -- Discord ne doit jamais bloquer le site
end $$;
revoke all on function cu_private.job_discord_sync(uuid) from public, anon, authenticated;

-- rejoue les mises à jour en attente (appelé chaque minute)
create or replace function cu_private.job_discord_retry_run()
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare x record;
begin
  delete from cu_private.job_discord_retry where tries >= 5;
  for x in select job_id from cu_private.job_discord_retry where next_at <= now() order by next_at limit 10 loop
    update cu_private.job_discord_retry set tries = tries + 1, next_at = now() + interval '1 minute' where job_id = x.job_id;
    perform cu_private.job_discord_sync(x.job_id);
  end loop;
exception when others then
  raise warning 'job_discord_retry_run: %', sqlerrm;
end $$;
revoke all on function cu_private.job_discord_retry_run() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('cu-job-discord-retry', '* * * * *', 'select cu_private.job_discord_retry_run()');
exception when others then
  raise notice 'pg_cron indisponible (%). Active-le dans Supabase > Database > Extensions puis relance ce script.', sqlerrm;
end $$;

-- rattrapage : les annonces des jobs ouverts récents sont remises à jour une fois
do $$
declare x record;
begin
  for x in select id from public.jobs
            where coalesce(discord_msg_id, '') <> '' and status in ('open','full')
              and greatest(created_at, coalesce(updated_at, created_at)) > now() - interval '1 hour'
            order by created_at desc limit 15 loop
    perform cu_private.job_discord_sync(x.id);
    perform pg_sleep(0.4);   -- reste sous la limite de débit de Discord
  end loop;
end $$;

-- contrôle : derniers jobs, avec ou sans message Discord (discord_msg_id vide = la publication a échoué)
select title, status, taken, slots, discord_msg_id is not null as sur_discord, created_at
  from public.jobs order by created_at desc limit 5;
