-- =====================================================================
-- COURIERS UNITED · Sécurité (passe du 26/12/2026)
-- 1) profiles : un joueur ne peut jamais se donner lui-même le rôle admin ni le statut de coursier.
-- 2) jobs : à la publication, l'identifiant du message Discord, le co-organisateur et la date viennent
--    toujours de la base (un joueur pouvait viser un autre message du salon Discord).
-- 3) preuves de mission : le lien doit commencer par https://
-- Ne concerne que les écritures directes d'un joueur : les fonctions du site et les admins ne changent pas.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================
begin;

create or replace function public.cu_profiles_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  -- « security invoker » : dans une fonction du site, current_user n'est pas anon / authenticated
  if current_user not in ('anon', 'authenticated') or public.cu_is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if coalesce(new.role, 'client') = 'admin' or coalesce(new.is_courier, false) or coalesce(new.courier_request, 'pending') = 'accepted' then
      raise exception 'not_allowed';
    end if;
  else
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or (coalesce(new.is_courier, false) and not coalesce(old.is_courier, false))
       or (new.courier_request is distinct from old.courier_request and coalesce(new.courier_request, 'pending') = 'accepted') then
      raise exception 'not_allowed';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.cu_profiles_guard() from public, anon, authenticated;
drop trigger if exists cu_profiles_guard on public.profiles;
create trigger cu_profiles_guard before insert or update on public.profiles
  for each row execute function public.cu_profiles_guard();

create or replace function public.cu_jobs_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.discord_msg_id := null;
    new.cohost_id := null;          -- passe par job_set_cohost()
    new.created_at := now();
    new.updated_at := now();
  end if;
  return new;
end $$;
revoke all on function public.cu_jobs_guard() from public, anon, authenticated;
drop trigger if exists cu_jobs_guard on public.jobs;
create trigger cu_jobs_guard before insert on public.jobs
  for each row execute function public.cu_jobs_guard();

-- « not valid » : les preuves déjà en ligne ne sont pas revérifiées
alter table public.job_takers drop constraint if exists job_takers_proof_https;
alter table public.job_takers add constraint job_takers_proof_https check (proof_url is null or proof_url ~* '^https://') not valid;

commit;

-- contrôle : doit afficher 3
select (select count(*) from pg_trigger where tgname in ('cu_profiles_guard', 'cu_jobs_guard'))
     + (select count(*) from pg_constraint where conname = 'job_takers_proof_https') as protections;
