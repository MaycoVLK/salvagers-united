-- Map : quatre types de lieux de plus (point quantum, station, bunker, rendez-vous). Peut être relancé sans risque.
alter table public.org_places drop constraint if exists org_places_kind_check;
alter table public.org_places add constraint org_places_kind_check
  check (kind in ('camp', 'cave', 'ore', 'wreck', 'post', 'land', 'view', 'danger', 'qt', 'station', 'bunker', 'meet'));
