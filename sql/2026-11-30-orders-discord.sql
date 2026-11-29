-- =====================================================================
-- COURIERS UNITED · Alerte Discord pour chaque nouvelle commande de livraison
-- Quand un joueur passe une commande (elle apparaît dans « Courier runs » pour les coursiers),
-- un message est posté sur le même salon Discord que les jobs, avec la même mention de rôle.
-- Utilise le webhook déjà enregistré dans cu_private.discord_hooks (clé 'jobs') : aucun secret ici.
-- À lancer une fois dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================
create extension if not exists pg_net;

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
      'url', h.site_url,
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

drop trigger if exists cu_order_discord on public.orders;
create trigger cu_order_discord after insert on public.orders
  for each row execute function cu_private.order_discord_alert();
