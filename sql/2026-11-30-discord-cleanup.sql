-- =====================================================================
-- COURIERS UNITED · Discord : les annonces annulées disparaissent du salon
-- - job ou event annulé : son message est supprimé ;
-- - commande de livraison annulée ou supprimée : son message est supprimé.
-- Les commandes portent maintenant leur identifiant dans le lien de l'annonce (?order=…),
-- ce qui permet au bot de retrouver le message. Les annonces de commandes publiées AVANT ce script
-- n'ont pas cet identifiant : elles restent à supprimer à la main si besoin.
-- À lancer APRÈS 2026-11-30-jobs-discord-recup.sql. Ré-exécutable sans risque.
-- Le bot doit pouvoir lire le salon (Voir le salon + Voir les anciens messages).
-- =====================================================================

-- supprime un message posté par le webhook
create or replace function cu_private.discord_webhook_delete(p_url text, p_msg text)
returns int language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare r extensions.http_response;
begin
  if coalesce(p_msg, '') = '' then return null; end if;
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '8000'); exception when others then null; end;
  r := extensions.http(('DELETE', p_url || '/messages/' || p_msg, array[]::extensions.http_header[], null, null)::extensions.http_request);
  if r.status not between 200 and 299 and r.status <> 404 then raise warning 'discord delete %: %', r.status, left(r.content, 200); end if;
  return r.status;
exception when others then
  raise warning 'discord_webhook_delete: %', sqlerrm;
  return null;
end $$;
revoke all on function cu_private.discord_webhook_delete(text, text) from public, anon, authenticated;

-- retrouve un message du salon des jobs dont le lien contient p_part (ex. '?order=<id>')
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
  if r is null or r.status not between 200 and 299 then return null; end if;
  for m in select value from jsonb_array_elements(r.content::jsonb) loop
    if coalesce(m->'embeds'->0->>'url', '') like '%' || p_part then return m->>'id'; end if;
  end loop;
  return null;
exception when others then
  raise warning 'discord_find_by_link: %', sqlerrm;
  return null;
end $$;
revoke all on function cu_private.discord_find_by_link(text) from public, anon, authenticated;

-- JOBS / EVENTS : un job annulé retire son annonce
create or replace function cu_private.job_discord_sync(p_job uuid)
returns void language plpgsql security definer set search_path = public, cu_private, extensions as $$
declare h cu_private.discord_hooks; j public.jobs; body jsonb; r extensions.http_response; mid text; ok boolean := false; wait_s numeric;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return; end if;
  select * into j from public.jobs where id = p_job;
  if not found then return; end if;
  -- identifiant perdu (publication trop lente) : on retrouve le message déjà posté avant d'en publier un autre
  if coalesce(j.discord_msg_id, '') = '' and j.created_at < now() - interval '20 seconds' then
    mid := cu_private.job_discord_find(p_job);
    if mid is not null then
      update public.jobs set discord_msg_id = mid where id = p_job;
      j.discord_msg_id := mid;
    elsif j.status not in ('open', 'full') then
      return;   -- job terminé ou annulé et message introuvable : inutile de republier
    end if;
  end if;
  -- job annulé : on retire l'annonce du salon (évite le flood)
  if j.status = 'cancelled' then
    if coalesce(j.discord_msg_id, '') <> '' then
      perform cu_private.discord_webhook_delete(h.url, j.discord_msg_id);
      update public.jobs set discord_msg_id = null where id = p_job;
    end if;
    delete from cu_private.job_discord_retry where job_id = p_job;
    return;
  end if;
  body := cu_private.job_discord_payload(j, h);
  begin perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '10000'); exception when others then null; end;
  begin
    if coalesce(j.discord_msg_id, '') = '' then
      r := extensions.http(('POST', h.url || '?wait=true', array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
      if r.status between 200 and 299 then
        mid := (r.content::jsonb)->>'id';
        if mid is not null then update public.jobs set discord_msg_id = mid where id = p_job; end if;
        ok := true;
      else
        raise warning 'discord post %: %', r.status, left(r.content, 300);
      end if;
    else
      r := extensions.http(('PATCH', h.url || '/messages/' || j.discord_msg_id, array[]::extensions.http_header[], 'application/json', body::text)::extensions.http_request);
      if r.status between 200 and 299 then ok := true;
      elsif r.status = 404 then ok := true;   -- message supprimé à la main sur Discord : on n'insiste pas
      else raise warning 'discord edit %: %', r.status, left(r.content, 300); end if;
    end if;
  exception when others then
    raise warning 'job_discord_sync http: %', sqlerrm;
  end;
  if ok then
    delete from cu_private.job_discord_retry where job_id = p_job;
  else
    -- modification ratée, OU publication sans réponse (le message est peut-être arrivé : on le cherchera au prochain essai)
    begin wait_s := coalesce(((r.content::jsonb)->>'retry_after')::numeric, 0); exception when others then wait_s := 0; end;
    insert into cu_private.job_discord_retry (job_id, tries, next_at)
    values (p_job, 0, now() + make_interval(secs => greatest(30, ceil(wait_s))))
    on conflict (job_id) do update set next_at = excluded.next_at;
  end if;
exception when others then
  raise warning 'job_discord_sync: %', sqlerrm;
end $$;
revoke all on function cu_private.job_discord_sync(uuid) from public, anon, authenticated;

-- COMMANDES : l'annonce porte l'identifiant de la commande (lien ?order=…)
create or replace function cu_private.order_discord_alert()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare h cu_private.discord_hooks; r jsonb; dl timestamptz; who text; items text; n int; mention text; fields jsonb; emb jsonb; arr jsonb; ts bigint; kind text;
begin
  begin
    r := to_jsonb(new);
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
    raise warning 'order_discord_alert: %', sqlerrm;
  end;
  return new;
end $$;

-- commande annulée ou supprimée : l'annonce est retirée du salon
create or replace function cu_private.order_discord_remove()
returns trigger language plpgsql security definer set search_path = public, cu_private as $$
declare h cu_private.discord_hooks; o jsonb; mid text;
begin
  begin
    if tg_op = 'UPDATE' then
      o := to_jsonb(new);
      if coalesce(o->>'status', '') <> 'cancelled' or coalesce(to_jsonb(old)->>'status', '') = 'cancelled' then return new; end if;
    else
      o := to_jsonb(old);
      if coalesce(o->>'status', '') not in ('pending', 'cancelled') then return old; end if;   -- seules les commandes encore « à prendre » ont une annonce utile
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
drop trigger if exists cu_order_discord_rm on public.orders;
create trigger cu_order_discord_rm after update of status on public.orders
  for each row execute function cu_private.order_discord_remove();
drop trigger if exists cu_order_discord_del on public.orders;
create trigger cu_order_discord_del after delete on public.orders
  for each row execute function cu_private.order_discord_remove();

-- nettoyage : annonces des jobs déjà annulés encore présentes sur Discord
do $$
declare x record; h cu_private.discord_hooks;
begin
  select * into h from cu_private.discord_hooks where key = 'jobs' and enabled;
  if not found then return; end if;
  for x in select id, discord_msg_id from public.jobs where status = 'cancelled' and coalesce(discord_msg_id, '') <> '' order by created_at desc limit 30 loop
    perform cu_private.discord_webhook_delete(h.url, x.discord_msg_id);
    update public.jobs set discord_msg_id = null where id = x.id;
    perform pg_sleep(0.4);
  end loop;
end $$;
