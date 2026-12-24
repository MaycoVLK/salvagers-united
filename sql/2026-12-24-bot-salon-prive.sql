-- Relier un salon Discord : distinguer « le bot n'est pas sur le serveur » de « le bot y est, mais le salon est privé ».
-- Part de la fonction en place ; si le texte attendu n'y est plus, on s'arrête sans rien changer. Peut être relancé.
do $patch$
declare d text; n text;
  a text := 'if r.status <> 200 then return jsonb_build_object(''ok'', false, ''why'', ''no_access''); end if;';
  b text := 'if r.status <> 200 then
    r := cu_private.discord_api(''GET'', ''/guilds/'' || g);
    return jsonb_build_object(''ok'', false, ''why'', case when r.status = 200 then ''hidden'' else ''no_access'' end);
  end if;';
begin
  d := pg_get_functiondef('public.org_discord_link(text)'::regprocedure);
  if position('''hidden''' in d) > 0 then return; end if;
  n := replace(d, a, b);
  if n = d then raise exception 'org_discord_link : définition inattendue, rien n''a été changé'; end if;
  execute n;
end $patch$;
