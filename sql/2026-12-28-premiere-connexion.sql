-- =====================================================================
-- Première connexion : « déjà fait » retenu sur le profil, donc sur tous les appareils du joueur
-- (cu-start.js). Tant que ce SQL n'est pas lancé, chaque navigateur s'en souvient de son côté.
-- Le vaisseau et son nom utilisent les colonnes déjà là : profiles.ship_class et profiles.ship_name.
-- Aucune donnée modifiée : tous les joueurs actuels verront l'écran « Tu voles avec quoi ? » une fois.
-- À lancer une fois dans l'éditeur SQL de Supabase. Peut être relancé sans risque.
-- =====================================================================
begin;
alter table public.profiles add column if not exists start_done_at timestamptz;
-- le site lit et écrit son propre profil : mêmes droits que les autres colonnes (la règle « son propre profil » s'applique)
grant select (start_done_at), update (start_done_at) on public.profiles to authenticated;
commit;

-- vérification : une ligne, start_done_at, timestamp with time zone
select column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'start_done_at';
