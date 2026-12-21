-- =====================================================================
-- COURIERS UNITED · Secourisme : nouveau type de job « rescue » (réanimation)
--   1) la catégorie est acceptée par la table jobs ;
--   2) un SOS est toujours simple : 1 secouriste, pas de date, pas de vaisseau, pas de preuve à envoyer ;
--      un seul SOS en cours par joueur, 6 par heure au plus ;
--   3) sans réponse au bout de 15 minutes, il se ferme tout seul (et son annonce Discord avec) ;
--   4) les SOS arrivent en temps réel sur le site et dans l'overlay ;
--   5) l'annonce Discord affiche « 🚑 Rescue ».
-- Aucune fonction existante n'est réécrite : l'annonce Discord est ajustée à partir de sa version actuelle en base.
-- Ré-exécutable sans risque.
-- =====================================================================

-- 1) catégorie
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.jobs'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%category%salvage%' loop
    execute format('alter table public.jobs drop constraint %I', c.conname);
  end loop;
  alter table public.jobs add constraint jobs_category_check
    check (category in ('bounty','crew','taxi','escort','cargo','mining','salvage','event','other','rescue'));
end $$;

-- 2) règles d'un SOS, vérifiées à la publication
create or replace function public.cu_job_rescue_rules()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.category <> 'rescue' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('cu_rescue:' || new.poster_id::text));   -- double clic : un seul SOS passe
  if exists (select 1 from public.jobs j where j.poster_id = new.poster_id and j.category = 'rescue'
              and (j.status = 'full' or (j.status = 'open' and j.updated_at > now() - interval '15 minutes'))) then
    raise exception 'rescue_active';
  end if;
  if (select count(*) from public.jobs j where j.poster_id = new.poster_id and j.category = 'rescue'
       and j.created_at > now() - interval '1 hour') >= 6 then
    raise exception 'rescue_limit';
  end if;
  new.slots := 1; new.ships := null; new.starts_at := null; new.proof_required := false;
  new.photo_url := null; new.target_handle := null; new.cohost_id := null;
  return new;
end $$;
revoke execute on function public.cu_job_rescue_rules() from public, anon, authenticated;
drop trigger if exists cu_job_a_rescue on public.jobs;
create trigger cu_job_a_rescue before insert on public.jobs for each row execute function public.cu_job_rescue_rules();

-- 3) SOS sans réponse : fermé après 15 min ; SOS accepté mais jamais confirmé : fermé après 24 h
create index if not exists cu_jobs_rescue_idx on public.jobs (updated_at) where category = 'rescue' and status in ('open','full');
create or replace function cu_private.rescue_expire()
returns void language sql security definer set search_path = public as $$
  update public.jobs set status = 'cancelled', updated_at = now()
   where category = 'rescue'
     and ((status = 'open' and updated_at < now() - interval '15 minutes')
       or (status = 'full' and updated_at < now() - interval '24 hours'));
$$;
revoke execute on function cu_private.rescue_expire() from public, anon, authenticated;
select cron.schedule('cu-rescue-expire', '*/5 * * * *', 'select cu_private.rescue_expire()');

-- 4) temps réel
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'jobs') then
    alter publication supabase_realtime add table public.jobs;
  end if;
end $$;

-- 5) Discord : on ajoute « rescue » dans la fonction telle qu'elle est aujourd'hui en base
do $$
declare f oid; src text; neu text;
begin
  select p.oid into f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'cu_private' and p.proname = 'job_discord_payload' limit 1;
  if f is null then raise notice 'job_discord_payload absente : annonce Discord inchangée'; return; end if;
  src := pg_get_functiondef(f);
  if src like '%''rescue''%' then return; end if;
  neu := replace(src, 'when ''event'' then ''📅 Event''', 'when ''event'' then ''📅 Event'' when ''rescue'' then ''🚑 Rescue''');
  neu := replace(neu, 'when ''event'' then ''📅 New event!''', 'when ''event'' then ''📅 New event!'' when ''rescue'' then ''🚑 SOS, a pilot is down!''');
  if neu = src then raise notice 'repères introuvables : le SOS sera annoncé en « Other » sur Discord'; return; end if;
  execute neu;
end $$;
