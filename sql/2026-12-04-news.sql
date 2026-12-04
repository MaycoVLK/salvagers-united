-- COURIERS UNITED · Nouveautés : dernière nouveauté vue (ou passée) par le joueur, sur tous ses appareils (cu-news.js)
alter table public.profiles add column if not exists news_seen text;
