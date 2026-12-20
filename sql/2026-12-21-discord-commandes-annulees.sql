-- =====================================================================
-- COURIERS UNITED · Discord : une commande de livraison annulée, livrée ou supprimée
-- retire son annonce du salon (comme les jobs).
-- 1) l'annonce d'une commande porte maintenant son identifiant dans son lien (?order=…) :
--    le bot peut ainsi retrouver le message ;
-- 2) commande qui passe en « cancelled » ou « delivered », ou qui est supprimée : message supprimé.
-- Les annonces publiées AVANT ce script n'ont pas l'identifiant : à supprimer à la main si besoin.
-- À lancer APRÈS 2026-12-20-discord-jobs-annules.sql (il crée discord_webhook_delete).
-- Ré-exécutable sans risque. Aucun secret ici : webhook et bot sont lus en base.
-- =====================================================================

-- retrouve un message du salon des jobs dont le lien se termine par p_part (ex. '?order=<id>')
create or replace function cu_private.discord_find_by_link(p_part text)
returns text language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; r extensions.http_response; cid text; m jsonb;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return null; end if;
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000'); exception when others then null; end;
  r := extensions.http(('GET', h.url, array[]::extensions.http_header[], null, null)::extensions.http_request);
  if r.status not between 200 and 299 then return null; end if;
  cid := (r.content::jsonb)->>'channel_id';
  if cid is null then return null; end if;
  r := cu_private.discord_api('GET', '/channels/' || cid || '/messages?limit=100');
  if r is null or r.status not between 200 and 299 then
    if r is not null then raise warning 'discord_find_by_link %: %', r.status, left(r.content, 200); end if;
    return null;
  end if;
  for m in select value from jsonb_array_elements(r.content::jsonb) loop
    if coalesce(m->'embeds'->0->>'url', '') like '%' || p_part then return m->>'id'; end if;
  end loop;
  return null;
exception when others then
  raise warning 'discord_find_by_link: %', sqlerrm;
  return null;
end $$;
revoke all on function cu_private.discord_find_by_link(text) from public, anon, authenticated;

-- annonce d'une commande (définition actuelle en base, seul le lien change : ?order=<id>)
create or replace function cu_private.order_discord_alert()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare h cu_private.discord_hooks; r jsonb; dl timestamptz; who text; items text; n int; mention text; fields jsonb; emb jsonb; arr jsonb; ts bigint; kind text;
begin
  begin
    r := to_jsonb(new);   -- lecture tolérante : marche même si une colonne optionnelle n'existe pas
    if coalesce(r->>'status', 'pending') <> 'pending' then return new; end if;
    select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
    if not found then return new; end if;
    select coalesce(nullif(p.rsi_handle, ''), p.discord_username, 'A player') into who from public.profiles p where p.id = (r->>'client_id')::uuid;
    arr := coalesce(r->'items', '[]'::jsonb);
    if jsonb_typeof(arr) = 'string' then begin arr := (arr#>>'{}')::jsonb; exception when others then arr := '[]'::jsonb; end; end if;
    if jsonb_typeof(arr) <> 'array' then arr := '[]'::jsonb; end if;
    select string_agg('• ' || coalesce(nullif(e->>'name', ''), '?') ||
             case when coalesce(nullif(e->>'qty', '')::numeric, 1) > 1 then ' ×' || (e->>'qty') else '' end, E'\n'),
           count(*)
      into items, n
      from jsonb_array_elements(arr) e;
    kind := case when r->>'order_type' = 'marketplace' then '🛒 Marketplace delivery' else '📦 Delivery' end;
    mention := case when coalesce(h.role_id, '') <> '' then '<@&' || h.role_id || '>' else '' end;
    fields := jsonb_build_array(
      jsonb_build_object('name', 'Deliver to', 'value', left(coalesce(nullif(r->>'destination_system', ''), '?') || coalesce(' · ' || nullif(r->>'exact_location', ''), ''), 200), 'inline', true),
      jsonb_build_object('name', 'Order value', 'value', to_char(coalesce(nullif(r->>'total_price', '')::numeric, nullif(r->>'gross_price', '')::numeric, 0), 'FM999,999,999,999') || ' aUEC', 'inline', true)
    );
    if coalesce(nullif(r->>'commission', '')::numeric, 0) > 0 then
      fields := fields || jsonb_build_array(jsonb_build_object('name', 'Courier pay', 'value', to_char((r->>'commission')::numeric, 'FM999,999,999,999') || ' aUEC', 'inline', true));
    end if;
    begin dl := nullif(r->>'deadline', '')::timestamptz; exception when others then dl := null; end;
    if dl is not null then
      ts := extract(epoch from dl)::bigint;
      fields := fields || jsonb_build_array(jsonb_build_object('name', 'Deliver before', 'value', '<t:' || ts || ':F> (<t:' || ts || ':R>)', 'inline', false));
    end if;
    fields := fields || jsonb_build_array(jsonb_build_object('name', 'Items' || case when coalesce(n, 0) > 1 then ' (' || n || ')' else '' end,
      'value', left(coalesce(nullif(items, ''), '—'), 1000), 'inline', false));
    emb := jsonb_build_object(
      'title', 'New delivery order',
      'url', h.site_url || '/?order=' || (r->>'id'),
      'description', 'A player needs a courier. Open **Jobs → Courier runs** on the website to take it.',
      'color', 4448398,
      'author', jsonb_build_object('name', 'Ordered by ' || coalesce(who, 'a player')),
      'fields', fields,
      'footer', jsonb_build_object('text', 'Couriers United · ' || kind),
      'timestamp', to_char(coalesce(nullif(r->>'created_at', '')::timestamptz, now()) at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );
    perform net.http_post(
      url := h.url,
      body := jsonb_build_object(
        'content', trim(mention || ' 📦 New delivery order, couriers wanted!'),
        'embeds', jsonb_build_array(emb),
        'allowed_mentions', case when coalesce(h.role_id, '') <> '' then jsonb_build_object('roles', jsonb_build_array(h.role_id)) else jsonb_build_object('parse', '[]'::jsonb) end
      ),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  exception when others then
    raise warning 'order_discord_alert: %', sqlerrm;   -- l'alerte ne doit jamais empêcher la commande
  end;
  return new;
end $$;

-- commande annulée, livrée ou supprimée : l'annonce est retirée du salon
create or replace function cu_private.order_discord_remove()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare h cu_private.discord_hooks; o jsonb; mid text;
begin
  begin
    if tg_op = 'UPDATE' then
      o := to_jsonb(new);
      -- seulement quand la commande QUITTE l'état « à prendre »
      if coalesce(o->>'status', '') not in ('cancelled', 'delivered')
         or coalesce(to_jsonb(old)->>'status', '') in ('cancelled', 'delivered') then return new; end if;
    else
      o := to_jsonb(old);
      if coalesce(o->>'status', '') <> 'pending' then return old; end if;   -- déjà retirée sinon
    end if;
    select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
    if not found then return coalesce(new, old); end if;
    mid := cu_private.discord_find_by_link('?order=' || (o->>'id'));
    if mid is not null then perform cu_private.discord_webhook_delete(h.url, mid); end if;
  exception when others then
    raise warning 'order_discord_remove: %', sqlerrm;   -- ne bloque jamais l'annulation
  end;
  return coalesce(new, old);
end $$;
revoke all on function cu_private.order_discord_remove() from public, anon, authenticated;

drop trigger if exists cu_order_discord_rm on public.orders;
create trigger cu_order_discord_rm after update of status on public.orders
  for each row execute function cu_private.order_discord_remove();
drop trigger if exists cu_order_discord_del on public.orders;
create trigger cu_order_discord_del after delete on public.orders
  for each row execute function cu_private.order_discord_remove();

-- contrôle : les deux déclencheurs doivent apparaître
select tgname from pg_trigger
 where tgrelid = 'public.orders'::regclass and tgname in ('cu_order_discord_rm', 'cu_order_discord_del');
