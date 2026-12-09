-- =====================================================================
-- COURIERS UNITED · Photos plus légères (egress Supabase)
-- 1. admin_heavy_photos : liste les photos en ligne (annonces, blueprints, logos de shop) trop lourdes ;
-- 2. admin_swap_photo   : remplace l'adresse d'une photo par sa version recompressée (dossier <admin>/opt/) ;
-- 3. limite de 5 Mo par fichier sur les deux buckets (filet de sécurité : le site compresse déjà avant l'envoi).
-- Admins seulement. À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create or replace function public.admin_heavy_photos(p_min bigint default 307200)
returns table(kind text, row_id uuid, url text, bytes bigint, mime text)
language plpgsql stable security definer set search_path = public, storage as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'not_allowed';
  end if;
  return query
  with refs as (
    select 'listing'::text k, l.id rid, l.photo_url u from public.marketplace_listings l where l.photo_url is not null and not coalesce(l.is_deleted, false)
    union all
    select 'blueprint', b.id, b.photo_url from public.blueprints b where b.photo_url is not null
    union all
    select 'shop', s.id, s.logo_url from public.marketplace_shops s where s.logo_url is not null
  )
  select r.k, r.rid, r.u, (o.metadata->>'size')::bigint, o.metadata->>'mimetype'
    from refs r
    join storage.objects o
      on o.bucket_id = 'marketplace-photos'
     and right(split_part(r.u, '?', 1), length(o.name) + 19) = 'marketplace-photos/' || o.name
   where (o.metadata->>'size')::bigint >= greatest(coalesce(p_min, 307200), 50000)
   order by 4 desc;
end $$;
revoke all on function public.admin_heavy_photos(bigint) from public, anon;
grant execute on function public.admin_heavy_photos(bigint) to authenticated;

create or replace function public.admin_swap_photo(p_kind text, p_id uuid, p_old text, p_new text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int := 0;
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role = 'admin') then
    raise exception 'not_allowed';
  end if;
  -- la nouvelle adresse doit pointer vers le dossier d'optimisation de cet admin, dans notre stockage
  if p_new is null or position('/storage/v1/object/public/marketplace-photos/' || me::text || '/opt/' in p_new) = 0 then
    raise exception 'bad_url';
  end if;
  if p_kind = 'listing' then
    update public.marketplace_listings set photo_url = p_new where id = p_id and photo_url = p_old;
  elsif p_kind = 'blueprint' then
    update public.blueprints set photo_url = p_new where id = p_id and photo_url = p_old;
  elsif p_kind = 'shop' then
    update public.marketplace_shops set logo_url = p_new where id = p_id and logo_url = p_old;
  else
    raise exception 'bad_kind';
  end if;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.admin_swap_photo(text, uuid, text, text) from public, anon;
grant execute on function public.admin_swap_photo(text, uuid, text, text) to authenticated;

-- filet de sécurité : plus aucun fichier de plus de 5 Mo
update storage.buckets set file_size_limit = 5242880 where id in ('marketplace-photos', 'ship-photos');
