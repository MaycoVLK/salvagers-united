-- COURIERS UNITED · Visite guidée : mémorise qu'un joueur l'a vue (ou passée), sur tous ses appareils
alter table public.profiles add column if not exists tour_done_at timestamptz;
