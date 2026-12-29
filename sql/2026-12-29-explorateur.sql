-- =====================================================================
-- COURIERS UNITED · Carrière EXPLORATEUR : rang et succès
-- Calculé par la base à partir de la Map des organisations, jamais du jeu.
--   · le rang compte les lieux notés, un seul par coin d'environ 2 km (inutile d'en noter dix au même endroit) ;
--   · un succès débloqué reste acquis, même si le lieu est supprimé ;
--   · seuls le nombre et les succès sont publics : jamais un nom de lieu ni une position.
-- À lancer après 2026-12-29-map-pour-tous.sql. Peut être relancé sans risque.
-- =====================================================================
create table if not exists public.explorer_achievements (
  user_id     uuid not null references auth.users(id) on delete cascade,
  key         text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.explorer_achievements enable row level security;
revoke all on public.explorer_achievements from anon, authenticated;
grant select on public.explorer_achievements to anon, authenticated;
drop policy if exists cu_explorer_ach_read on public.explorer_achievements;
create policy cu_explorer_ach_read on public.explorer_achievements for select to anon, authenticated using (true);
-- aucune policy d'écriture : seules les fonctions ci-dessous écrivent

create or replace function cu_private.explorer_eval(p_user uuid)
returns text[] language plpgsql security definer set search_path = 'public', 'cu_private' as $$
declare s record; got text[] := '{}'; k text; newk text[] := '{}';
begin
  if p_user is null then return newk; end if;
  with mine as (
    select p.*, z.img, z.id as zid,
      case when p.world in ('nyxi', 'delamar') then 'Nyx'
           when p.world in ('pyroi', 'monox', 'bloom', 'pyroiv', 'pyrov', 'ignis', 'vatra', 'adir', 'fairo', 'fuego', 'vuur', 'terminus') then 'Pyro' else 'Stanton' end as sys
    from public.org_places p left join public.org_zones z on z.place_id = p.id where p.author_id = p_user
  )
  select count(*) as n,
    count(distinct (world, round(lat::numeric, 1), round(lon::numeric, 1)))                    as spots,
    count(*) filter (where kind = 'camp')                                                      as camp,
    count(*) filter (where kind = 'cave')                                                      as cave,
    count(*) filter (where kind = 'wreck')                                                     as wreck,
    count(*) filter (where zid is not null and img is null and cardinality(photos) = 0)        as lazy,
    count(*) filter (where cardinality(photos) >= 5)                                           as five,
    count(*) filter (where details ?& array['air', 'temp', 'sky', 'risk', 'ground', 'ship', 'car', 'cover', 'loot', 'water', 'near']) as detailed,
    count(*) filter (where details->>'air' = 'tox')                                            as tox,
    count(*) filter (where abs(lat) >= 75)                                                     as pole,
    count(distinct world)                                                                      as worlds,
    count(distinct sys)                                                                        as systems,
    (select count(*) from public.org_plots o where o.author_id = p_user)                       as plots,
    (select coalesce(max(c), 0) from (select count(*) c from public.org_plots o join mine m on m.zid = o.zone_id where o.author_id is distinct from p_user group by o.zone_id) q) as town
  into s from mine;

  if s.n >= 1        then got := got || 'e_first'::text; end if;
  if s.camp >= 1     then got := got || 'e_camp'::text; end if;
  if s.lazy >= 1     then got := got || 'e_lazy'::text; end if;
  if s.five >= 1     then got := got || 'e_photo'::text; end if;
  if s.detailed >= 1 then got := got || 'e_full'::text; end if;
  if s.spots >= 10   then got := got || 'e_ten'::text; end if;
  if s.worlds >= 5   then got := got || 'e_worlds'::text; end if;
  if s.systems >= 3  then got := got || 'e_suns'::text; end if;
  if s.cave >= 3     then got := got || 'e_cave'::text; end if;
  if s.wreck >= 1    then got := got || 'e_wreck'::text; end if;
  if s.pole >= 1     then got := got || 'e_pole'::text; end if;
  if s.tox >= 1      then got := got || 'e_tox'::text; end if;
  if s.plots >= 1    then got := got || 'e_home'::text; end if;
  if s.town >= 3     then got := got || 'e_town'::text; end if;

  foreach k in array got loop
    insert into public.explorer_achievements (user_id, key) values (p_user, k) on conflict do nothing;
    if found then newk := newk || k; end if;
  end loop;
  return newk;
end $$;
revoke all on function cu_private.explorer_eval(uuid) from public, anon, authenticated;

-- les succès tombent tout seuls : un lieu, son dessin ou une parcelle vient d'être enregistré
create or replace function cu_private.explorer_touch()
returns trigger language plpgsql security definer set search_path = 'public', 'cu_private' as $$
begin
  begin
    perform cu_private.explorer_eval(new.author_id);
    if tg_table_name = 'org_plots' then perform cu_private.explorer_eval((select p.author_id from public.org_zones z join public.org_places p on p.id = z.place_id where z.id = new.zone_id)); end if;
  exception when others then raise warning 'explorer_touch: %', sqlerrm;   -- un succès ne doit jamais empêcher d'enregistrer un lieu
  end;
  return null;
end $$;
revoke all on function cu_private.explorer_touch() from public, anon, authenticated;
drop trigger if exists cu_explorer_place on public.org_places;
create trigger cu_explorer_place after insert or update on public.org_places for each row execute function cu_private.explorer_touch();
drop trigger if exists cu_explorer_zone on public.org_zones;
create trigger cu_explorer_zone after insert or update on public.org_zones for each row execute function cu_private.explorer_touch();
drop trigger if exists cu_explorer_plot on public.org_plots;
create trigger cu_explorer_plot after insert on public.org_plots for each row execute function cu_private.explorer_touch();

-- le nombre de lieux d'un joueur, pour son rang : un nombre, rien d'autre
create or replace function public.explorer_stats(p_user uuid)
returns integer language sql stable security definer set search_path = 'public' as $$
  select count(distinct (world, round(lat::numeric, 1), round(lon::numeric, 1)))::int from public.org_places where author_id = p_user
$$;
revoke all on function public.explorer_stats(uuid) from public;
grant execute on function public.explorer_stats(uuid) to anon, authenticated;

-- les lieux déjà notés comptent
select cu_private.explorer_eval(u) from (select author_id u from public.org_places union select author_id from public.org_plots) q where u is not null;
notify pgrst, 'reload schema';
