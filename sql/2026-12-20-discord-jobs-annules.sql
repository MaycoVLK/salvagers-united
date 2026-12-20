-- =====================================================================
-- COURIERS UNITED · Discord : un job annulé (ou terminé) disparaît VRAIMENT du salon
-- Cause : la fonction qui supprime un message Discord (cu_private.discord_webhook_delete)
-- n'a jamais été créée en base. La synchro plantait en silence : le message restait,
-- sans même passer en « Cancelled ».
-- 1) crée la fonction manquante ;
-- 2) retire maintenant les annonces des jobs déjà annulés ou terminés (25 au 20/12).
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque. Aucun secret ici :
-- le lien du webhook est lu dans cu_private.discord_hooks.
-- =====================================================================

-- supprime un message posté par le webhook (404 = déjà supprimé : on ignore)
create or replace function cu_private.discord_webhook_delete(p_url text, p_msg text)
returns int language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare r extensions.http_response;
begin
  if coalesce(p_msg, '') = '' then return null; end if;
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000'); exception when others then null; end;
  r := extensions.http(('DELETE', p_url || '/messages/' || p_msg, array[]::extensions.http_header[], null, null)::extensions.http_request);
  if r.status not between 200 and 299 and r.status <> 404 then
    raise warning 'discord delete %: %', r.status, left(r.content, 200);
  end if;
  return r.status;
exception when others then
  raise warning 'discord_webhook_delete: %', sqlerrm;
  return null;
end $$;
revoke all on function cu_private.discord_webhook_delete(text, text) from public, anon, authenticated;

-- nettoyage : annonces des jobs annulés ou terminés encore présentes dans le salon
do $$
declare x record;
begin
  for x in select id from public.jobs
            where status in ('cancelled', 'completed') and coalesce(discord_msg_id, '') <> ''
            order by created_at desc limit 60 loop
    perform cu_private.job_discord_sync(x.id);   -- supprime le message et vide discord_msg_id
    perform pg_sleep(0.4);                      -- reste sous la limite de débit de Discord
  end loop;
end $$;

-- contrôle : doit afficher 0
select count(*) as annonces_restantes
  from public.jobs
 where status in ('cancelled', 'completed') and coalesce(discord_msg_id, '') <> '';
