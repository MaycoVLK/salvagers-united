-- =====================================================================
-- COURIERS UNITED · ORGANISATIONS, 3e lot : le bot partout, jobs publics chez les organisations, couleur de l'organisation
-- 1) Serveur de CU : le vrai bot remplace le webhook (jobs, livraisons, équipiers dispo). Si le bot n'a pas accès au salon,
--    rien ne change : le webhook continue. Les annonces déjà postées par le webhook restent mises à jour par lui.
-- 2) Serveur d'une organisation : en plus de ses jobs réservés, elle peut recevoir tous les jobs publics (interrupteur, éteint au départ).
--    Le SOS d'un de ses membres y est toujours annoncé.
-- 3) orgs.color : les jobs réservés portent la couleur, le nom et le logo de l'organisation (Discord et site).
-- À lancer après 2026-12-23-organisations-2.sql (ne plus relancer les précédents). Ré-exécutable sans risque.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1) COULEUR
-- ---------------------------------------------------------------------
alter table public.orgs add column if not exists color text;
alter table public.orgs drop constraint if exists orgs_color_ok;
alter table public.orgs add constraint orgs_color_ok check (color is null or color ~ '^#[0-9a-f]{6}$');
-- choisie par le chef ; sinon la principale de son thème ; sinon une couleur tirée de son identifiant (toujours la même)
create or replace function cu_private.org_color(o public.orgs)
returns text language sql stable as $$
  select coalesce(o.color, o.theme->'c'->>(case when o.theme->>'b' = 'bord' then 1 else 0 end),
    (array['#3fa7ff','#b06bff','#22c7a9','#ff5f8f','#e0c02f','#5fd04a','#ff7a45','#7d8cff'])[1 + (hashtext(o.id::text) & 7)]);
$$;
revoke all on function cu_private.org_color(public.orgs) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2) SERVEUR DE CU : LE BOT À LA PLACE DU WEBHOOK
-- ---------------------------------------------------------------------
alter table cu_private.discord_hooks add column if not exists bot_channel text;   -- salon où le bot poste ; vide = webhook

-- poster, modifier ou supprimer une annonce : par le bot, sinon par le webhook (aussi pour les messages que le webhook a écrits)
create or replace function cu_private.hook_call(h cu_private.discord_hooks, p_method text, p_msg text, p_body jsonb default null)
returns extensions.http_response language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare r extensions.http_response;
begin
  if h.bot_channel is not null then
    r := cu_private.discord_api(p_method, '/channels/' || h.bot_channel || '/messages' || coalesce('/' || p_msg, ''), p_body);
    if r.status is not null and r.status not in (401, 403) then return r; end if;
  end if;
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000'); exception when others then null; end;
  return extensions.http((p_method, h.url || case when p_msg is null then '?wait=true' else '/messages/' || p_msg end, array[]::extensions.http_header[],
    case when p_body is null then null else 'application/json' end, p_body::text)::extensions.http_request);
end $$;
-- le salon des annonces
create or replace function cu_private.hook_where(h cu_private.discord_hooks)
returns extensions.http_response language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare r extensions.http_response;
begin
  if h.bot_channel is null then return extensions.http(('GET', h.url, array[]::extensions.http_header[], null, null)::extensions.http_request); end if;
  r.status := 200; r.content := jsonb_build_object('channel_id', h.bot_channel)::text; return r;
end $$;
-- livraisons : même appel qu'avant (net.http_post), par le bot dès qu'il est en place
create or replace function cu_private.hook_post(url text, body jsonb, headers jsonb)
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare h cu_private.discord_hooks;
begin
  select * into h from cu_private.discord_hooks x where x.url = hook_post.url and x.bot_channel is not null limit 1;
  if found then perform cu_private.hook_call(h, 'POST', null, hook_post.body);
  else perform net.http_post(url := hook_post.url, body := hook_post.body, headers := hook_post.headers); end if;
end $$;
create or replace function cu_private.discord_webhook_delete(p_url text, p_msg text)
returns int language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare r extensions.http_response; h cu_private.discord_hooks;
begin
  if coalesce(p_msg, '') = '' then return null; end if;
  select * into h from cu_private.discord_hooks x where x.url = p_url limit 1;
  if not found then h.url := p_url; end if;
  r := cu_private.hook_call(h, 'DELETE', p_msg);
  if r.status not between 200 and 299 and r.status <> 404 then raise warning 'discord delete %: %', r.status, left(r.content, 200); end if;
  return r.status;
exception when others then
  raise warning 'discord_webhook_delete: %', sqlerrm;
  return null;
end $$;

-- les fonctions en place passent par hook_call ; si le texte attendu n'y est plus, on s'arrête net sans rien changer
do $patch$
declare d text; n text; x record;
begin
  for x in select * from (values
    ('cu_private.job_discord_sync(uuid)', 'extensions.http((''POST'', h.url || ''?wait=true'', array[]::extensions.http_header[], ''application/json'', body::text)::extensions.http_request)', 'cu_private.hook_call(h, ''POST'', null, body)'),
    ('cu_private.job_discord_sync(uuid)', 'extensions.http((''PATCH'', h.url || ''/messages/'' || j.discord_msg_id, array[]::extensions.http_header[], ''application/json'', body::text)::extensions.http_request)', 'cu_private.hook_call(h, ''PATCH'', j.discord_msg_id, body)'),
    ('cu_private.crew_board_sync()', 'extensions.http((''POST'', h.url || ''?wait=true'', array[]::extensions.http_header[], ''application/json'', body::text)::extensions.http_request)', 'cu_private.hook_call(h, ''POST'', null, body)'),
    ('cu_private.crew_board_sync()', 'extensions.http((''PATCH'', h.url || ''/messages/'' || st.board_msg_id, array[]::extensions.http_header[], ''application/json'', body::text)::extensions.http_request)', 'cu_private.hook_call(h, ''PATCH'', st.board_msg_id, body)'),
    ('cu_private.job_discord_find(uuid)', 'extensions.http((''GET'', h.url, array[]::extensions.http_header[], null, null)::extensions.http_request)', 'cu_private.hook_where(h)'),
    ('cu_private.discord_find_by_link(text)', 'extensions.http((''GET'', h.url, array[]::extensions.http_header[], null, null)::extensions.http_request)', 'cu_private.hook_where(h)'),
    ('cu_private.order_discord_alert()', 'perform net.http_post(', 'perform cu_private.hook_post(')
  ) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure);
    if position(x.b in d) = 0 then
      n := replace(d, x.a, x.b);
      if n = d then raise exception '% : définition inattendue', x.f; end if;
      execute n;
    end if;
  end loop;
end $patch$;

-- passe un salon du webhook au bot, après un vrai essai d'écriture (message supprimé aussitôt). Renvoie ce qui s'est passé.
create or replace function cu_private.hook_to_bot(p_key text)
returns text language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; r extensions.http_response; c text; old text;
begin
  select * into h from cu_private.discord_hooks where key = p_key and enabled;
  if not found then return 'non utilisé'; end if;
  if h.bot_channel is not null then return 'OK, déjà fait'; end if;
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000'); exception when others then null; end;
  r := cu_private.hook_where(h);
  if r.status is distinct from 200 then return 'webhook introuvable (' || coalesce(r.status::text, '?') || ')'; end if;
  c := (r.content::jsonb)->>'channel_id';
  r := cu_private.discord_api('POST', '/channels/' || c || '/messages', jsonb_build_object('embeds', jsonb_build_array(jsonb_build_object('description', 'Couriers United Bot is taking over this channel.'))));
  if r.status is null or r.status not between 200 and 299 then return 'le bot ne peut pas écrire dans ce salon (' || coalesce(r.status::text, '?') || ') : le webhook continue'; end if;
  perform cu_private.discord_api('DELETE', '/channels/' || c || '/messages/' || ((r.content::jsonb)->>'id'));
  if p_key = 'crew' then
    select board_msg_id into old from cu_private.crew_state where id = 1;
    if coalesce(old, '') <> '' then perform cu_private.hook_call(h, 'DELETE', old); update cu_private.crew_state set board_msg_id = null where id = 1; end if;
  end if;
  update cu_private.discord_hooks set bot_channel = c where key = p_key;
  if p_key = 'crew' then perform cu_private.crew_board_sync(); end if;
  return 'OK, le bot a pris le relais';
end $$;

-- ---------------------------------------------------------------------
-- 3) SERVEURS DES ORGANISATIONS
-- ---------------------------------------------------------------------
alter table cu_private.org_discord add column if not exists public boolean not null default false;   -- recevoir aussi les jobs publics
-- une annonce par job ET par organisation
do $k$ begin
  if (select count(*) from information_schema.key_column_usage where table_schema = 'cu_private' and table_name = 'org_job_msgs' and constraint_name = 'org_job_msgs_pkey') = 1 then
    alter table cu_private.org_job_msgs drop constraint org_job_msgs_pkey;
    alter table cu_private.org_job_msgs add constraint org_job_msgs_pkey primary key (job_id, org_id);
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'cu_private' and table_name = 'org_discord_retry' and column_name = 'org_id') then
    delete from cu_private.org_discord_retry;
    alter table cu_private.org_discord_retry drop constraint org_discord_retry_pkey;
    alter table cu_private.org_discord_retry add column org_id uuid not null;
    alter table cu_private.org_discord_retry add constraint org_discord_retry_pkey primary key (job_id, org_id);
  end if;
end $k$;

drop function if exists cu_private.org_discord_later(uuid);
create or replace function cu_private.org_discord_later(p_job uuid, p_org uuid, p_wait int default 30)
returns void language sql security definer set search_path = public, cu_private as $$
  insert into cu_private.org_discord_retry (job_id, org_id, next_at) values (p_job, p_org, now() + make_interval(secs => p_wait))
  on conflict (job_id, org_id) do update set next_at = excluded.next_at, tries = case when p_wait = 0 then 0 else org_discord_retry.tries end;
$$;

-- l'organisation « d'un des nôtres » : celle à qui le job est réservé, ou celle du pilote à terre
create or replace function cu_private.job_home_org(j public.jobs)
returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(j.org_id, case when j.category = 'rescue' then (select m.org_id from public.org_members m where m.user_id = j.poster_id) end);
$$;

-- l'annonce d'un job chez une organisation : postée, tenue à jour, puis retirée
create or replace function cu_private.org_discord_post(p_job uuid, p_org uuid)
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare j public.jobs; g public.orgs; o cu_private.org_discord; m cu_private.org_job_msgs; h cu_private.discord_hooks; r extensions.http_response; body jsonb; emb jsonb; ours boolean; want boolean;
begin
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
  select * into m from cu_private.org_job_msgs where job_id = p_job and org_id = p_org;
  select * into o from cu_private.org_discord where org_id = p_org;
  select * into g from public.orgs where id = p_org;
  ours := cu_private.job_home_org(j) is not distinct from p_org;
  want := o.org_id is not null and j.status in ('open', 'full') and (ours or (j.org_id is null and (o.public or m.msg_id is not null)));

  if not want then
    if m.msg_id is not null then
      r := cu_private.discord_api('DELETE', '/channels/' || m.channel_id || '/messages/' || m.msg_id);
      if r.status is null or r.status = 429 or r.status >= 500 then perform cu_private.org_discord_later(p_job, p_org); return; end if;
      delete from cu_private.org_job_msgs where job_id = p_job and org_id = p_org;
    end if;
    delete from cu_private.org_discord_retry where job_id = p_job and org_id = p_org; return;
  end if;
  if m.msg_id is null and (
       (ours and not (case when j.category = 'event' then o.events else o.jobs end) and not (j.org_id is null and o.public))
       or (j.org_id is null and exists (select 1 from cu_private.discord_hooks k where k.key = 'jobs' and k.enabled and k.bot_channel = o.channel_id))) then   -- même salon que CU : déjà annoncé
    delete from cu_private.org_discord_retry where job_id = p_job and org_id = p_org; return;
  end if;

  h.site_url := 'https://www.couriers-united.space';
  body := cu_private.job_discord_payload(j, h);
  emb := body->'embeds'->0;
  if ours then
    emb := emb || jsonb_build_object('color', greatest(1, ('x' || substr(cu_private.org_color(g), 2))::bit(24)::int),
      'author', jsonb_strip_nulls(jsonb_build_object('name', left(g.name || ' · ' || (emb->'author'->>'name'), 250), 'icon_url', nullif(g.logo_url, ''))),
      'footer', jsonb_build_object('text', g.name || case when j.org_id is null then ' · One of yours' else ' · Members only' end || ' · Updated live'));
  else
    emb := emb || jsonb_build_object('footer', jsonb_build_object('text', 'Couriers United · Public · Updated live'));
  end if;
  body := body || jsonb_build_object('embeds', jsonb_build_array(emb), 'content', case when ours then '' else '🌐 Public · ' end || replace(body->>'content', '@CREW ALERT ', ''));   -- pas de mention chez eux
  if m.msg_id is null then
    r := cu_private.discord_api('POST', '/channels/' || o.channel_id || '/messages', body);
    if r.status between 200 and 299 then
      insert into cu_private.org_job_msgs (job_id, org_id, channel_id, msg_id) values (p_job, p_org, o.channel_id, (r.content::jsonb)->>'id')
        on conflict (job_id, org_id) do update set channel_id = excluded.channel_id, msg_id = excluded.msg_id;
    end if;
  else
    r := cu_private.discord_api('PATCH', '/channels/' || m.channel_id || '/messages/' || m.msg_id, body);
    if r.status = 404 then delete from cu_private.org_discord_retry where job_id = p_job and org_id = p_org; return; end if;   -- message effacé chez eux : on ne le reposte pas
  end if;
  if r.status between 200 and 299 then
    delete from cu_private.org_discord_retry where job_id = p_job and org_id = p_org;
    if o.error is not null then update cu_private.org_discord set error = null where org_id = p_org; end if;
  elsif r.status in (401, 403, 404) then   -- bot retiré ou salon inaccessible : inutile d'insister, l'organisation est prévenue sur sa page
    update cu_private.org_discord set error = 'no_access', updated_at = now() where org_id = p_org;
    delete from cu_private.org_discord_retry where job_id = p_job and org_id = p_org;
  else
    perform cu_private.org_discord_later(p_job, p_org);
  end if;
exception when others then
  raise warning 'org_discord_post: %', sqlerrm;   -- Discord ne doit jamais bloquer le site
  begin perform cu_private.org_discord_later(p_job, p_org); exception when others then null; end;
end $$;

-- un job change : tout de suite chez les siens ; pour les autres serveurs, mis en file (envoyée chaque minute), le joueur n'attend pas
create or replace function cu_private.org_discord_sync(p_job uuid)
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare j public.jobs; mine uuid; fresh boolean;
begin
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
  mine := cu_private.job_home_org(j);
  if mine is not null and (exists (select 1 from cu_private.org_discord where org_id = mine) or exists (select 1 from cu_private.org_job_msgs where job_id = p_job and org_id = mine)) then perform cu_private.org_discord_post(p_job, mine); end if;
  fresh := j.org_id is null and j.status in ('open', 'full') and (j.created_at > now() - interval '2 days' or j.starts_at > now());
  perform cu_private.org_discord_later(p_job, z.org_id, 0) from (
    select org_id from cu_private.org_job_msgs where job_id = p_job
    union select d.org_id from cu_private.org_discord d where fresh and d.public and d.error is null
  ) z where z.org_id is distinct from mine;
exception when others then
  raise warning 'org_discord_sync: %', sqlerrm;
end $$;

create or replace function cu_private.org_discord_run()
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare x record; t0 timestamptz := clock_timestamp();
begin
  delete from cu_private.org_discord_retry where tries >= 5;
  for x in select q.job_id, q.org_id from cu_private.org_discord_retry q join public.jobs j on j.id = q.job_id where q.next_at <= now() order by (j.category = 'rescue') desc, q.next_at limit 120 loop
    exit when clock_timestamp() - t0 > interval '40 seconds';   -- le reste part à la minute suivante
    update cu_private.org_discord_retry set tries = tries + 1, next_at = now() + interval '1 minute' where job_id = x.job_id and org_id = x.org_id;
    perform cu_private.org_discord_post(x.job_id, x.org_id);
  end loop;
exception when others then
  raise warning 'org_discord_run: %', sqlerrm;
end $$;
create or replace function cu_private.job_discord_retry_run()
returns void language plpgsql security definer set search_path = public, cu_private as $$
declare x record;
begin
  delete from cu_private.job_discord_retry where tries >= 5;
  for x in select job_id from cu_private.job_discord_retry where next_at <= now() order by next_at limit 10 loop
    update cu_private.job_discord_retry set tries = tries + 1, next_at = now() + interval '1 minute' where job_id = x.job_id;
    perform cu_private.job_discord_sync(x.job_id);
  end loop;
exception when others then
  raise warning 'job_discord_retry_run: %', sqlerrm;
end $$;
do $c$ begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'cu-org-discord';
  perform cron.schedule('cu-org-discord', '* * * * *', 'select cu_private.org_discord_run()');
end $c$;

create or replace function cu_private.job_discord_alert()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if new.org_id is null then perform cu_private.job_discord_sync(new.id); end if;
  perform cu_private.org_discord_sync(new.id);
  return new;
end $$;
create or replace function cu_private.job_discord_update()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
begin
  if (to_jsonb(new) - 'updated_at' - 'discord_msg_id') is distinct from (to_jsonb(old) - 'updated_at' - 'discord_msg_id') then
    if coalesce(new.discord_msg_id, '') <> '' or (new.org_id is null and new.status in ('open', 'full')) then
      perform cu_private.job_discord_sync(new.id);
    end if;
    perform cu_private.org_discord_sync(new.id);
  end if;
  return new;
end $$;

drop function if exists public.org_discord_set(boolean, boolean, boolean);
create or replace function public.org_discord_set(p_jobs boolean, p_events boolean, p_off boolean default false, p_public boolean default null)
returns text language plpgsql security definer set search_path = public, cu_private as $$
declare o uuid;
begin
  select org_id into o from public.org_members where user_id = auth.uid() and role in ('owner', 'officer');
  if o is null then raise exception 'org_not_allowed'; end if;
  if p_off then delete from cu_private.org_discord where org_id = o;
  else update cu_private.org_discord set jobs = coalesce(p_jobs, jobs), events = coalesce(p_events, events), public = coalesce(p_public, public), updated_at = now() where org_id = o; end if;
  return 'ok';
end $$;

-- couleur et interrupteur « jobs publics » : ajoutés aux fonctions en place
do $patch$
declare d text; n text; x record;
begin
  for x in select * from (values
    ('public.org_me()', '''theme'', o.theme)', '''theme'', o.theme, ''color'', cu_private.org_color(o), ''color_own'', o.color)'),
    ('public.org_me()', '''events'', d.events,', '''events'', d.events, ''public'', d.public,'),
    ('public.org_peek(text)', '''about'', o.about,', '''about'', o.about, ''color'', cu_private.org_color(o),'),
    ('public.org_list()', 'select o.*, (select', 'select o.*, cu_private.org_color(o) as tint, (select'),
    ('public.org_list()', '''about'', q.about,', '''about'', q.about, ''color'', q.tint,')
  ) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure);
    if position(x.b in d) = 0 then
      n := replace(d, x.a, x.b);
      if n = d then raise exception '% : définition inattendue', x.f; end if;
      execute n;
    end if;
  end loop;
  -- org_create et org_update reçoivent la couleur (null = inchangée, '' = automatique)
  if to_regprocedure('public.org_create(text,text,text,text,text,jsonb)') is not null then
    d := pg_get_functiondef('public.org_create(text,text,text,text,text,jsonb)'::regprocedure);
    n := replace(replace(replace(d, 'p_theme jsonb DEFAULT NULL::jsonb)', 'p_theme jsonb DEFAULT NULL::jsonb, p_color text DEFAULT NULL::text)'), 'about, theme)', 'about, theme, color)'), 'nullif(p_theme, ''{}''::jsonb))', 'nullif(p_theme, ''{}''::jsonb), nullif(lower(p_color), ''''))');
    if (length(n) - length(replace(n, 'color', ''))) / 5 <> 3 then raise exception 'org_create : définition inattendue'; end if;
    execute n; drop function public.org_create(text, text, text, text, text, jsonb);
  end if;
  if to_regprocedure('public.org_update(text,text,text,text,text,jsonb)') is not null then
    d := pg_get_functiondef('public.org_update(text,text,text,text,text,jsonb)'::regprocedure);
    n := replace(replace(d, 'p_theme jsonb DEFAULT NULL::jsonb)', 'p_theme jsonb DEFAULT NULL::jsonb, p_color text DEFAULT NULL::text)'), 'theme = case when p_theme is null', 'color = case when p_color is null then color else nullif(lower(p_color), '''') end, theme = case when p_theme is null');
    if (length(n) - length(replace(n, 'color', ''))) / 5 <> 5 then raise exception 'org_update : définition inattendue'; end if;
    execute n; drop function public.org_update(text, text, text, text, text, jsonb);
  end if;
end $patch$;

revoke all on function public.org_create(text, text, text, text, text, jsonb, text), public.org_update(text, text, text, text, text, jsonb, text), public.org_discord_set(boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.org_create(text, text, text, text, text, jsonb, text), public.org_update(text, text, text, text, text, jsonb, text), public.org_discord_set(boolean, boolean, boolean, boolean) to authenticated;
do $g$
declare f text;
begin
  foreach f in array array['hook_call(cu_private.discord_hooks,text,text,jsonb)','hook_where(cu_private.discord_hooks)','hook_post(text,jsonb,jsonb)','hook_to_bot(text)','discord_webhook_delete(text,text)','org_discord_later(uuid,uuid,int)','job_home_org(public.jobs)','org_discord_post(uuid,uuid)','org_discord_sync(uuid)','org_discord_run()','job_discord_retry_run()'] loop
    execute 'revoke all on function cu_private.' || f || ' from public, anon, authenticated';
  end loop;
end $g$;

commit;
notify pgrst, 'reload schema';

-- Le bot prend le relais du webhook sur le serveur de CU. Attendu : « OK » deux fois.
-- Si un salon répond autre chose, donne au bot l'accès à ce salon, puis relance seulement cette dernière requête.
select cu_private.hook_to_bot('jobs') as salon_des_jobs, cu_private.hook_to_bot('crew') as salon_des_equipiers;
