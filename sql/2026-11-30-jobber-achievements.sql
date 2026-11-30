-- =====================================================================
-- COURIERS UNITED · Succès de la carrière JOBBER
-- Tout est calculé côté serveur à partir des données du site (jobs + job_takers),
-- jamais du jeu : un succès ne peut pas être « forcé » depuis le navigateur.
--   · une « mission réussie » = une participation validée (job_takers.status = 'validated')
--     sur un job organisé par quelqu'un d'autre (ni l'organisateur ni le co-organisateur) ;
--   · les succès se débloquent tout seuls (trigger) dès qu'une mission est validée
--     ou qu'un job est terminé ; une fois débloqué, un succès reste acquis.
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create table if not exists public.job_achievements (
  user_id     uuid not null references auth.users(id) on delete cascade,
  key         text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.job_achievements enable row level security;
grant select on public.job_achievements to anon, authenticated;
drop policy if exists cu_job_ach_read on public.job_achievements;
create policy cu_job_ach_read on public.job_achievements for select to anon, authenticated using (true);
-- aucune policy d'écriture : seules les fonctions ci-dessous (security definer) écrivent

-- ---------------------------------------------------------------------
-- Calcul des succès d'un joueur. Renvoie les clés débloquées par CET appel.
-- ---------------------------------------------------------------------
create or replace function cu_private.job_ach_eval(p_user uuid)
returns text[] language plpgsql security definer set search_path = public, cu_private as $$
declare
  s record; got text[] := '{}'; k text; newk text[] := '{}';
begin
  if p_user is null then return newk; end if;

  with mine as (   -- missions réussies (côté preneur)
    select j.* from public.job_takers t join public.jobs j on j.id = t.job_id
     where t.taker_id = p_user and t.status = 'validated'
       and j.poster_id <> p_user and j.cohost_id is distinct from p_user
  ), hosted as (   -- jobs que j'organise (ou co-organise)
    select j.* from public.jobs j where j.poster_id = p_user or j.cohost_id = p_user
  )
  select
    (select count(*) from mine)                                                        as done,
    (select count(*) from mine where category = 'bounty')                              as bounty,
    (select count(*) from mine where category = 'escort')                              as escort,
    (select count(*) from mine where category = 'event' or ships is not null)          as crew,
    (select count(distinct system) from mine where system in ('Stanton','Pyro','Nyx')) as systems,
    (select coalesce(max(reward), 0) from mine)                                        as top_reward,
    (select count(distinct category) from mine)                                        as cats,
    (select count(*) from mine where is_pirate)                                        as pirate,
    (select count(*) from public.job_takers t where t.taker_id = p_user and t.status = 'abandoned') as abandoned,
    (select count(*) from hosted h join public.job_takers t on t.job_id = h.id
       where t.status = 'validated' and t.taker_id <> h.poster_id and t.taker_id is distinct from h.cohost_id) as host_ok,
    (select coalesce(max(n), 0) from (
       select count(*) n from hosted h join public.job_takers t on t.job_id = h.id
        where h.status = 'completed' and (h.category = 'event' or h.ships is not null)
          and t.status = 'validated' and t.taker_id <> h.poster_id and t.taker_id is distinct from h.cohost_id
        group by h.id) x)                                                              as fleet_max,
    (select coalesce(sum(h.reward), 0) from public.jobs h join public.job_takers t on t.job_id = h.id
       where h.poster_id = p_user and t.status = 'validated' and t.taker_id <> p_user)  as paid
  into s;

  if s.done >= 1          then got := array_append(got, 'j_first'); end if;
  if s.done >= 5          then got := array_append(got, 'j_five'); end if;
  if s.done >= 20         then got := array_append(got, 'j_twenty'); end if;
  if s.bounty >= 3        then got := array_append(got, 'j_bounty'); end if;
  if s.escort >= 3        then got := array_append(got, 'j_escort'); end if;
  if s.crew >= 1          then got := array_append(got, 'j_crew'); end if;
  if s.systems >= 3       then got := array_append(got, 'j_verse'); end if;
  if s.top_reward >= 500000 then got := array_append(got, 'j_payday'); end if;
  if s.cats >= 5          then got := array_append(got, 'j_allround'); end if;
  if s.pirate >= 1        then got := array_append(got, 'j_pirate'); end if;
  if s.done >= 10 and s.abandoned = 0 then got := array_append(got, 'j_clean'); end if;
  if s.host_ok >= 1       then got := array_append(got, 'j_host'); end if;
  if s.fleet_max >= 5     then got := array_append(got, 'j_admiral'); end if;
  if s.paid >= 1000000    then got := array_append(got, 'j_patron'); end if;

  foreach k in array got loop
    insert into public.job_achievements (user_id, key) values (p_user, k)
      on conflict do nothing;
    if found then newk := array_append(newk, k); end if;
  end loop;
  return newk;
end $$;
revoke all on function cu_private.job_ach_eval(uuid) from public, anon, authenticated;

-- Le joueur connecté peut demander une mise à jour de SES succès (filet de sécurité côté site)
create or replace function public.job_ach_sync()
returns text[] language sql security definer set search_path = public, cu_private as $$
  select cu_private.job_ach_eval(auth.uid());
$$;
grant execute on function public.job_ach_sync() to authenticated;

-- ---------------------------------------------------------------------
-- Déblocage automatique : à chaque validation de mission / fin de job
-- ---------------------------------------------------------------------
create or replace function cu_private.job_ach_on_taker()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare j record;
begin
  begin
    if new.status in ('validated','abandoned') and (tg_op = 'INSERT' or new.status is distinct from old.status) then
      perform cu_private.job_ach_eval(new.taker_id);
      if new.status = 'validated' then
        select poster_id, cohost_id into j from public.jobs where id = new.job_id;
        perform cu_private.job_ach_eval(j.poster_id);
        if j.cohost_id is not null then perform cu_private.job_ach_eval(j.cohost_id); end if;
      end if;
    end if;
  exception when others then
    raise warning 'job_ach_on_taker: %', sqlerrm;   -- un succès ne doit jamais bloquer une validation
  end;
  return new;
end $$;
drop trigger if exists cu_job_ach_taker on public.job_takers;
create trigger cu_job_ach_taker after insert or update of status on public.job_takers
  for each row execute function cu_private.job_ach_on_taker();

create or replace function cu_private.job_ach_on_job()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare t record;
begin
  begin
    if new.status = 'completed' and old.status is distinct from 'completed' then
      perform cu_private.job_ach_eval(new.poster_id);
      if new.cohost_id is not null then perform cu_private.job_ach_eval(new.cohost_id); end if;
      for t in select taker_id from public.job_takers where job_id = new.id and status = 'validated' loop
        perform cu_private.job_ach_eval(t.taker_id);
      end loop;
    end if;
  exception when others then
    raise warning 'job_ach_on_job: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists cu_job_ach_job on public.jobs;
create trigger cu_job_ach_job after update of status on public.jobs
  for each row execute function cu_private.job_ach_on_job();

-- ---------------------------------------------------------------------
-- Rattrapage : les joueurs qui ont déjà des missions ou des jobs reçoivent leurs succès
-- ---------------------------------------------------------------------
do $$
declare u uuid;
begin
  for u in
    select taker_id from public.job_takers
    union select poster_id from public.jobs
    union select cohost_id from public.jobs where cohost_id is not null
  loop
    perform cu_private.job_ach_eval(u);
  end loop;
end $$;
