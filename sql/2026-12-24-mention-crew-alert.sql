-- Règle la mention du rôle CREW ALERT dans les annonces du serveur de CU (jobs et livraisons).
-- Le bot retrouve lui-même le rôle sur le serveur. Peut être relancé sans risque.
create or replace function pg_temp.regler_crew_alert() returns text language plpgsql as $$
declare c text; ancien text; r extensions.http_response; g text; n int; rid text; nom text; libre boolean;
begin
  select bot_channel, role_id into c, ancien from cu_private.discord_hooks where key = 'jobs' and enabled;
  if c is null then return 'Le bot n''a pas encore pris le relais du salon des jobs.'; end if;
  r := cu_private.discord_api('GET', '/channels/' || c);
  if r.status is distinct from 200 then return 'Le bot ne voit pas le salon (' || coalesce(r.status::text, '?') || ').'; end if;
  g := (r.content::jsonb)->>'guild_id';
  r := cu_private.discord_api('GET', '/guilds/' || g || '/roles');
  if r.status is distinct from 200 then return 'Rôles illisibles (' || coalesce(r.status::text, '?') || ').'; end if;
  select count(*), min(x->>'id'), min(x->>'name'), bool_or((x->>'mentionable')::boolean) into n, rid, nom, libre
    from jsonb_array_elements(r.content::jsonb) x where x->>'name' ~* 'crew[^a-z]*alert';
  if n <> 1 then return n || ' rôle(s) nommé(s) CREW ALERT sur le serveur : rien n''a été changé.'; end if;
  update cu_private.discord_hooks set role_id = rid where key = 'jobs';
  return 'OK, rôle « ' || nom || ' » ' || case when ancien = rid then '(déjà réglé)' else 'enregistré' end
    || case when libre then ', le bot peut le mentionner.' else ', il reste à donner au bot le droit de mentionner les rôles dans ce salon.' end;
end $$;
select pg_temp.regler_crew_alert() as resultat;
