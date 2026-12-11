-- Raffinerie : le joueur note ce qu'il a mis à raffiner en jeu (où, quel minerai, temps restant).
-- Le site et l'overlay affichent un compte à rebours dans « Priorités », puis une notification
-- persistante quand c'est prêt ; un clic dessus (ack_at) la fait disparaître partout.
-- Ré-exécutable. Aucune donnée d'un autre joueur n'est visible (RLS : propriétaire uniquement).

create table if not exists public.refinery_jobs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  location   text not null check (char_length(btrim(location)) between 1 and 80),
  material   text not null check (char_length(btrim(material)) between 1 and 60),
  scu        numeric check (scu is null or (scu > 0 and scu <= 100000)),
  ends_at    timestamptz not null,
  ack_at     timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists refinery_jobs_user_idx on public.refinery_jobs (user_id, ends_at) where ack_at is null;

alter table public.refinery_jobs enable row level security;

drop policy if exists refinery_jobs_select on public.refinery_jobs;
drop policy if exists refinery_jobs_insert on public.refinery_jobs;
drop policy if exists refinery_jobs_update on public.refinery_jobs;
drop policy if exists refinery_jobs_delete on public.refinery_jobs;
create policy refinery_jobs_select on public.refinery_jobs for select to authenticated using (user_id = auth.uid());
create policy refinery_jobs_insert on public.refinery_jobs for insert to authenticated with check (user_id = auth.uid());
create policy refinery_jobs_update on public.refinery_jobs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy refinery_jobs_delete on public.refinery_jobs for delete to authenticated using (user_id = auth.uid());

revoke all on public.refinery_jobs from anon, authenticated;
grant select, insert, delete on public.refinery_jobs to authenticated;
grant update (ack_at, ends_at) on public.refinery_jobs to authenticated;

-- garde-fous : fin dans 14 jours au plus, 30 ressources en cours par joueur ;
-- les lignes récupérées depuis plus de 7 jours sont effacées au passage
create or replace function public.refinery_jobs_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ends_at > now() + interval '14 days' then
    raise exception 'refinery_too_long' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' then return new; end if;
  delete from public.refinery_jobs where user_id = new.user_id and ack_at < now() - interval '7 days';
  if (select count(*) from public.refinery_jobs where user_id = new.user_id and ack_at is null) >= 30 then
    raise exception 'refinery_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.refinery_jobs_guard() from public, anon, authenticated;

drop trigger if exists refinery_jobs_guard on public.refinery_jobs;
create trigger refinery_jobs_guard before insert or update of ends_at on public.refinery_jobs
  for each row execute function public.refinery_jobs_guard();
