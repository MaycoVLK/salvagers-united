-- =====================================================================
-- COURIERS UNITED · Module JOBS (contrats entre joueurs)
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
--
-- jobs        : les annonces de jobs publiées par un joueur (le « jobber »)
-- job_takers  : les joueurs qui ont accepté un job (une ligne par preneur)
-- Toutes les actions sensibles passent par des fonctions (RPC) qui vérifient
-- qui a le droit de faire quoi : accepter, abandonner, envoyer une preuve,
-- valider/refuser une preuve, annuler ou clôturer un job.
-- =====================================================================

create table if not exists public.jobs (
  id            uuid primary key default gen_random_uuid(),
  poster_id     uuid not null references auth.users(id) on delete cascade,
  category      text not null check (category in ('bounty','crew','taxi','escort','cargo','mining','salvage','other')),
  is_pirate     boolean not null default false,
  title         text not null check (char_length(title) between 3 and 80),
  description   text check (char_length(description) <= 1200),
  reward        bigint not null default 0 check (reward >= 0 and reward <= 10000000000),
  system        text check (system in ('Stanton','Pyro','Nyx','Any')),
  location      text check (char_length(location) <= 80),
  target_handle text check (char_length(target_handle) <= 40),
  slots         int  not null default 1 check (slots between 1 and 20),
  taken         int  not null default 0,
  proof_required boolean not null default false,
  status        text not null default 'open' check (status in ('open','full','completed','cancelled')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists cu_jobs_status_idx on public.jobs (status, created_at desc);
create index if not exists cu_jobs_poster_idx on public.jobs (poster_id, created_at desc);

create table if not exists public.job_takers (
  job_id      uuid not null references public.jobs(id) on delete cascade,
  taker_id    uuid not null references auth.users(id) on delete cascade,
  status      text not null default 'accepted' check (status in ('accepted','submitted','validated','rejected','abandoned')),
  proof_url   text check (char_length(proof_url) <= 500),
  proof_note  text check (char_length(proof_note) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (job_id, taker_id)
);
create index if not exists cu_job_takers_taker_idx on public.job_takers (taker_id, updated_at desc);

alter table public.jobs enable row level security;
alter table public.job_takers enable row level security;

-- Lecture : le tableau des jobs est public (visiteurs compris)
grant select on public.jobs to anon, authenticated;
drop policy if exists cu_jobs_read on public.jobs;
create policy cu_jobs_read on public.jobs for select to anon, authenticated using (true);

-- Publier : un joueur connecté publie en son nom
grant insert, update on public.jobs to authenticated;
drop policy if exists cu_jobs_insert on public.jobs;
create policy cu_jobs_insert on public.jobs for insert to authenticated
  with check (poster_id = auth.uid() and status = 'open' and taken = 0);

-- Modifier : seulement son propre job, tant qu'il est ouvert (le statut et les places passent par les RPC)
drop policy if exists cu_jobs_update on public.jobs;
create policy cu_jobs_update on public.jobs for update to authenticated
  using (poster_id = auth.uid() and status in ('open','full'))
  with check (poster_id = auth.uid());

-- Preneurs : visibles par le preneur lui-même et par l'auteur du job
grant select on public.job_takers to authenticated;
drop policy if exists cu_job_takers_read on public.job_takers;
create policy cu_job_takers_read on public.job_takers for select to authenticated
  using (taker_id = auth.uid() or exists (select 1 from public.jobs j where j.id = job_id and j.poster_id = auth.uid()));

-- Petite aide : notification sans jamais bloquer l'action si la table refuse la catégorie
create or replace function public.cu_job_notify(p_user uuid, p_job uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  begin
    insert into public.notifications (user_id, category, ref_id) values (p_user, 'jobs', p_job);
  exception when others then null;
  end;
end $$;

-- ACCEPTER un job
create or replace function public.job_accept(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; me uuid := auth.uid(); prev text;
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
  return 'ok';
end $$;

-- ABANDONNER un job accepté
create or replace function public.job_abandon(p_job uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; j public.jobs;
begin
  select status into st from public.job_takers where job_id = p_job and taker_id = me for update;
  if st is null or st not in ('accepted','rejected','submitted') then raise exception 'not_taker'; end if;
  update public.job_takers set status = 'abandoned', updated_at = now() where job_id = p_job and taker_id = me;
  update public.jobs set taken = greatest(taken - 1, 0),
         status = case when status = 'full' then 'open' else status end, updated_at = now()
   where id = p_job returning * into j;
  perform public.cu_job_notify(j.poster_id, p_job);
  return 'ok';
end $$;

-- ENVOYER la preuve (capture d'écran + note)
create or replace function public.job_submit(p_job uuid, p_url text, p_note text)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text; poster uuid;
begin
  select status into st from public.job_takers where job_id = p_job and taker_id = me for update;
  if st is null or st not in ('accepted','rejected') then raise exception 'not_taker'; end if;
  update public.job_takers set status = 'submitted', proof_url = nullif(left(p_url, 500), ''), proof_note = nullif(left(p_note, 500), ''), updated_at = now()
   where job_id = p_job and taker_id = me;
  select poster_id into poster from public.jobs where id = p_job;
  perform public.cu_job_notify(poster, p_job);
  return 'ok';
end $$;

-- VALIDER / REFUSER la mission d'un preneur (auteur du job uniquement)
create or replace function public.job_review(p_job uuid, p_taker uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; nvalid int;
begin
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  update public.job_takers set status = case when p_ok then 'validated' else 'rejected' end, updated_at = now()
   where job_id = p_job and taker_id = p_taker and status in ('submitted','accepted');
  if not found then raise exception 'nothing_to_review'; end if;
  select count(*) into nvalid from public.job_takers where job_id = p_job and status = 'validated';
  if p_ok and nvalid >= j.slots then
    update public.jobs set status = 'completed', updated_at = now() where id = p_job;
  end if;
  perform public.cu_job_notify(p_taker, p_job);
  return 'ok';
end $$;

-- ANNULER (job retiré) ou CLÔTURER (mission terminée) — auteur du job uniquement
create or replace function public.job_set_status(p_job uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare j public.jobs; t record;
begin
  if p_status not in ('cancelled','completed') then raise exception 'bad_status'; end if;
  select * into j from public.jobs where id = p_job for update;
  if not found or j.poster_id <> auth.uid() then raise exception 'not_poster'; end if;
  if j.status in ('cancelled','completed') then raise exception 'already_closed'; end if;
  update public.jobs set status = p_status, updated_at = now() where id = p_job;
  for t in select taker_id from public.job_takers where job_id = p_job and status in ('accepted','submitted','rejected') loop
    perform public.cu_job_notify(t.taker_id, p_job);
  end loop;
  return 'ok';
end $$;

grant execute on function public.job_accept(uuid), public.job_abandon(uuid), public.job_submit(uuid, text, text),
  public.job_review(uuid, uuid, boolean), public.job_set_status(uuid, text) to authenticated;
revoke execute on function public.cu_job_notify(uuid, uuid) from anon, authenticated;

-- Statistiques d'un joueur (profil, espace Jobs) : uniquement des compteurs, aucune donnée personnelle
create or replace function public.job_stats(p_user uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'posted',     (select count(*) from public.jobs j where j.poster_id = p_user and j.status <> 'cancelled'),
    'completed',  (select count(*) from public.jobs j where j.poster_id = p_user and j.status = 'completed'),
    'paid',       (select coalesce(sum(j.reward),0) from public.job_takers t join public.jobs j on j.id = t.job_id where j.poster_id = p_user and t.status = 'validated'),
    'active',     (select count(*) from public.job_takers t where t.taker_id = p_user and t.status in ('accepted','submitted','rejected')),
    'validated',  (select count(*) from public.job_takers t where t.taker_id = p_user and t.status = 'validated'),
    'earned',     (select coalesce(sum(j.reward),0) from public.job_takers t join public.jobs j on j.id = t.job_id where t.taker_id = p_user and t.status = 'validated'),
    'abandoned',  (select count(*) from public.job_takers t where t.taker_id = p_user and t.status = 'abandoned')
  );
$$;
grant execute on function public.job_stats(uuid) to anon, authenticated;
