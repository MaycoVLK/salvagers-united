-- COURIERS UNITED · Jobs : photo facultative sur les annonces
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
alter table public.jobs add column if not exists photo_url text;
alter table public.jobs drop constraint if exists jobs_photo_url_len;
alter table public.jobs add constraint jobs_photo_url_len check (photo_url is null or char_length(photo_url) <= 500);
