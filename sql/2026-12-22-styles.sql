-- COURIERS UNITED · Style du site choisi par le joueur (cu-look.js), le même sur tous ses appareils et dans l'overlay.
-- Valeur : 'style:palette', par exemple 'neon:acide' ; ':' = Terminal ambre ; vide = jamais choisi.
alter table public.profiles add column if not exists ui_look text;
alter table public.profiles drop constraint if exists profiles_ui_look_ok;
alter table public.profiles add constraint profiles_ui_look_ok check (ui_look is null or ui_look ~ '^[a-z]{0,12}:[a-z0-9]{0,12}$');
