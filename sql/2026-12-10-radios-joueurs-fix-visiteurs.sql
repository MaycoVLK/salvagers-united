-- Radios des joueurs : correctif de la règle de lecture (visiteurs non connectés)
-- La règle lisait directement profiles, que le rôle anon n'a pas le droit de lire : erreur pour les visiteurs.
create or replace function public.cu_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
grant execute on function public.cu_is_admin() to anon, authenticated;
drop policy if exists "radios: approved, own or admin" on public.player_radios;
create policy "radios: approved, own or admin" on public.player_radios for select
  using (status = 'approved' or owner_id = auth.uid() or public.cu_is_admin());
