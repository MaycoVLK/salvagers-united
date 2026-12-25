-- Les annonces réservées à une organisation peuvent mentionner un rôle de son serveur (org_discord.role_id, vide = aucune mention).
-- Réglé ici pour les organisations reliées au serveur de CU : rôle CREW ALERT. Peut être relancé sans risque.
begin;
alter table cu_private.org_discord add column if not exists role_id text;

do $patch$
declare d text; n text; a text; b text;
begin
  -- annonce : la mention en tête, seulement pour les jobs, évènements et SOS de l'organisation
  d := pg_get_functiondef('cu_private.org_discord_post(uuid,uuid)'::regprocedure);
  if position('o.role_id' in d) = 0 then
    a := 'replace(body->>''content'', ''@CREW ALERT '', ''''));';
    b := a || '
  if ours and coalesce(o.role_id, '''') <> '''' then
    body := body || jsonb_build_object(''content'', ''<@&'' || o.role_id || ''> '' || (body->>''content''), ''allowed_mentions'', jsonb_build_object(''roles'', jsonb_build_array(o.role_id)));
  end if;';
    n := replace(d, a, b);
    if n = d then raise exception 'org_discord_post : définition inattendue, rien n''a été changé'; end if;
    execute n;
  end if;
  -- changement de serveur : le rôle de l'ancien serveur est oublié
  d := pg_get_functiondef('public.org_discord_link(text)'::regprocedure);
  if position('role_id' in d) = 0 then
    a := 'do update set guild_id = excluded.guild_id,';
    n := replace(d, a, 'do update set role_id = case when org_discord.guild_id = excluded.guild_id then org_discord.role_id end, guild_id = excluded.guild_id,');
    if n = d then raise exception 'org_discord_link : définition inattendue, rien n''a été changé'; end if;
    execute n;
  end if;
end $patch$;
commit;

create or replace function pg_temp.regler_mentions() returns text language plpgsql as $$
declare c text; r extensions.http_response; g text; n int; rid text; nom text; libre boolean; orgas text;
begin
  select bot_channel into c from cu_private.discord_hooks where key = 'jobs' and enabled;
  if c is null then return 'Le bot n''a pas encore pris le relais du salon des jobs.'; end if;
  r := cu_private.discord_api('GET', '/channels/' || c);
  if r.status is distinct from 200 then return 'Le bot ne voit pas le salon des jobs (' || coalesce(r.status::text, '?') || ').'; end if;
  g := (r.content::jsonb)->>'guild_id';
  r := cu_private.discord_api('GET', '/guilds/' || g || '/roles');
  if r.status is distinct from 200 then return 'Rôles illisibles (' || coalesce(r.status::text, '?') || ').'; end if;
  select count(*), min(x->>'id'), min(x->>'name'), bool_or((x->>'mentionable')::boolean) into n, rid, nom, libre
    from jsonb_array_elements(r.content::jsonb) x where x->>'name' ~* 'crew[^a-z]*alert';
  if n <> 1 then return n || ' rôle(s) nommé(s) CREW ALERT sur le serveur : rien n''a été réglé.'; end if;
  update cu_private.discord_hooks set role_id = rid where key = 'jobs';
  with u as (update cu_private.org_discord set role_id = rid where guild_id = g returning org_id, channel_name)
  select string_agg(o.name || ' (#' || u.channel_name || ')', ', ') into orgas from u join public.orgs o on o.id = u.org_id;
  return 'OK, rôle « ' || nom || ' » réglé pour les annonces publiques et pour : ' || coalesce(orgas, 'aucune organisation sur ce serveur')
    || case when libre then '. Le bot peut le mentionner.' else '. Il faut que le bot ait le droit de mentionner les rôles dans ces salons.' end;
end $$;
select pg_temp.regler_mentions() as resultat;
