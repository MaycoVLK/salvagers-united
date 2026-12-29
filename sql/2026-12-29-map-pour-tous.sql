-- La Map s'ouvre à toutes les organisations, et la boussole règle son horloge sur celle du serveur.
-- À lancer après 2026-12-29-lieux-fusion.sql. Peut être relancé sans risque.

-- 1) l'organisation du joueur, sans la liste d'essai (cu_private.org_map ne sert plus)
create or replace function cu_private.map_org()
returns uuid language sql stable security definer set search_path = 'public', 'cu_private' as $$
  select m.org_id from public.org_members m join public.orgs o on o.id = m.org_id and o.deleted_at is null where m.user_id = auth.uid()
$$;

-- 2) l'heure du serveur en millisecondes : mesurée cinq fois de suite, on garde la meilleure mesure.
--    Les astres tournent (700 m/s à l'équateur de Nyx I) : l'horloge d'un PC ne suffit pas. Ne lit aucune table.
create or replace function public.cu_now()
returns bigint language sql volatile set search_path = '' as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
revoke all on function public.cu_now() from public, anon;
grant execute on function public.cu_now() to authenticated;
notify pgrst, 'reload schema';
