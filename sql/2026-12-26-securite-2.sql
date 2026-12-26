-- =====================================================================
-- COURIERS UNITED · Sécurité, suite de l'audit du 26/12/2026
-- 1) commandes : un joueur ne peut plus créer une commande déjà « livrée » ou attribuée à un coursier,
--    ni annuler une commande livrée, ni changer autre chose que le statut en annulant.
-- 2) livraisons : un coursier avance étape par étape (plus de saut direct vers « livrée »),
--    et ne peut relâcher qu'une livraison en cours.
-- 3) cu_job_notify : fonction interne, plus appelable de l'extérieur.
-- 4) stockage : images uniquement (ni HTML, ni SVG). 5) droit TRUNCATE inutile retiré.
-- Fonctions reprises de leur définition en base au 26/12/2026. Ré-exécutable sans risque.
-- =====================================================================
begin;

create or replace function public.cu_orders_guard()
returns trigger language plpgsql set search_path = public as $$
declare st text;
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;   -- fonctions du site : inchangées
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.courier_id := null; new.accepted_at := null; new.purchased_at := null;
    new.resource_offer_id := null; new.created_at := now(); new.updated_at := now();
  else
    if old.status not in ('pending', 'accepted', 'cancelled') then raise exception 'order_locked'; end if;
    st := new.status; new := old; new.status := st; new.updated_at := now();
  end if;
  return new;
end $$;
revoke all on function public.cu_orders_guard() from public, anon, authenticated;
drop trigger if exists cu_orders_guard on public.orders;
create trigger cu_orders_guard before insert or update on public.orders
  for each row execute function public.cu_orders_guard();

create or replace function public.advance_order(order_id uuid, new_status text)
returns table(client_id uuid, order_type text, listing_id uuid, destination_system text, exact_location text, items jsonb, total_price numeric)
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not exists (select 1 from public.orders where id = order_id and courier_id = auth.uid()) then
    raise exception 'Non autorisé : ce n''est pas ta livraison.';
  end if;
  return query
  update public.orders o
  set status = new_status, updated_at = now()
  where o.id = order_id
    and ((o.status = 'accepted' and (new_status = 'purchased' or (new_status = 'in_transit' and o.order_type = 'marketplace')))
      or (o.status = 'purchased' and new_status = 'in_transit')
      or (o.status = 'in_transit' and new_status = 'delivered'))
  returning o.client_id, o.order_type, o.listing_id, o.destination_system, o.exact_location, o.items, o.total_price;
end;
$function$;

create or replace function public.release_order(order_id uuid)
returns table(client_id uuid)
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not exists (
    select 1 from public.orders where id = order_id and courier_id = auth.uid() and status in ('accepted', 'purchased', 'in_transit')
  ) then
    raise exception 'Non autorisé : ce n''est pas ta livraison.';
  end if;

  return query
  update public.orders o
  set status = 'pending', courier_id = null, accepted_at = null, updated_at = now()
  where o.id = order_id
  returning o.client_id;
end;
$function$;

revoke all on function public.cu_job_notify(uuid, uuid) from public, anon, authenticated;

update storage.buckets set allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'image/avif']
 where id in ('marketplace-photos', 'ship-photos');

revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

commit;
