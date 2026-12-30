-- Candidature coursier : un message de motivation est obligatoire.
-- Avant, un ancien bouton du profil envoyait la demande sans message. Désormais seule la fonction courier_apply()
-- (message de 40 caractères au moins + charte acceptée) peut mettre une demande en attente.
-- Peut être relancé sans risque. À lancer après la mise en ligne du site.
create or replace function public.cu_profiles_guard()
returns trigger language plpgsql set search_path to 'public' as $function$
begin
  -- « security invoker » : dans une fonction du site, current_user n'est pas anon / authenticated
  if current_user not in ('anon', 'authenticated') or public.cu_is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if coalesce(new.role, 'client') = 'admin' or coalesce(new.is_courier, false) or new.courier_request in ('accepted', 'pending') then
      raise exception 'not_allowed';
    end if;
  else
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or (coalesce(new.is_courier, false) and not coalesce(old.is_courier, false))
       or (new.courier_request is distinct from old.courier_request and new.courier_request in ('accepted', 'pending'))
       or new.courier_app_msg is distinct from old.courier_app_msg
       or new.courier_app_at is distinct from old.courier_app_at then
      raise exception 'not_allowed';
    end if;
  end if;
  return new;
end $function$;
