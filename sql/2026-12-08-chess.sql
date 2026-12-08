-- =====================================================================
-- Couriers United · Échecs (Arcade) — parties en différé entre deux joueurs
-- Une partie = UNE ligne : la liste de ses coups en notation UCI (« e2e4 e7e5 g1f3 … »), environ 5 octets par coup.
-- Aucune écriture tant que personne ne joue ; un coup = 1 appel (chess_move) qui met à jour la ligne.
-- Notifications : au plus UNE ligne « chess » par partie et par joueur (l'ancienne est remplacée à chaque coup).
-- Ménage automatique (sans tâche planifiée) à chaque ouverture de la liste :
--   · 30 jours sans coup → la partie est perdue au temps par le joueur qui devait jouer ;
--   · parties terminées depuis plus de 180 jours → supprimées.
-- Les clients rejouent la liste depuis le début et vérifient chaque coup (règles complètes dans cu-chess-engine.js).
-- =====================================================================

create table if not exists public.chess_games (
  id          uuid primary key default gen_random_uuid(),
  white       uuid not null references public.profiles(id) on delete cascade,
  black       uuid not null references public.profiles(id) on delete cascade,
  created_by  uuid not null references public.profiles(id) on delete cascade,
  moves       text not null default '',
  ply         smallint not null default 0,
  status      text not null default 'active' check (status in ('active', 'done', 'declined')),
  result      text check (result in ('1-0', '0-1', '1/2')),
  reason      text check (reason in ('mate', 'resign', 'stalemate', 'repetition', 'fifty', 'material', 'agreement', 'timeout', 'declined')),
  draw_by     uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (white <> black),
  check (length(moves) <= 4000)
);
create index if not exists chess_games_white on public.chess_games (white, status, updated_at desc);
create index if not exists chess_games_black on public.chess_games (black, status, updated_at desc);
alter table public.chess_games enable row level security;
revoke all on public.chess_games from anon;
revoke insert, update, delete on public.chess_games from authenticated;
grant select on public.chess_games to authenticated;
drop policy if exists "chess_read_own" on public.chess_games;
create policy "chess_read_own" on public.chess_games for select to authenticated using (auth.uid() in (white, black));

-- prévenir l'adversaire : une seule notification « chess » par partie (on remplace la précédente).
-- Protégé : si la table des notifications refuse la ligne, le coup est quand même enregistré.
create or replace function public.chess_ping(p_user uuid, p_game uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  begin
    delete from public.notifications where user_id = p_user and category = 'chess' and ref_id = p_game;
    insert into public.notifications (user_id, category, ref_id) values (p_user, 'chess', p_game);
  exception when others then null;
  end;
end $$;
revoke all on function public.chess_ping(uuid, uuid) from public, anon, authenticated;

-- nouvelle partie : couleur au hasard (ou choisie), message dans la messagerie de l'adversaire
-- (refusé si l'un a bloqué l'autre : dm_block_guard sur direct_messages annule tout)
create or replace function public.chess_new(p_opp uuid, p_color text default 'random')
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); gid uuid; w uuid; b uuid; mid uuid; c text := coalesce(p_color, 'random');
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_opp is null or p_opp = me or not exists (select 1 from public.profiles where id = p_opp) then raise exception 'bad_guest'; end if;
  if (select count(*) from public.chess_games where created_by = me and created_at > now() - interval '10 minutes') >= 6 then raise exception 'too_many'; end if;
  if (select count(*) from public.chess_games where status = 'active' and me in (white, black)) >= 30 then raise exception 'too_many_games'; end if;
  if c = 'random' then c := case when random() < .5 then 'white' else 'black' end; end if;
  if c = 'white' then w := me; b := p_opp; else w := p_opp; b := me; end if;
  insert into public.chess_games (white, black, created_by) values (w, b, me) returning id into gid;
  insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, p_opp, '::chess::' || jsonb_build_object('id', gid)::text) returning id into mid;
  insert into public.notifications (user_id, category, ref_id) values (p_opp, 'direct_message', mid);
  return jsonb_build_object('id', gid, 'white', w, 'black', b);
end $$;
revoke all on function public.chess_new(uuid, text) from public, anon;
grant execute on function public.chess_new(uuid, text) to authenticated;

-- jouer un coup. p_ply = nombre de coups déjà joués vu par le client (deux onglets ouverts ne jouent jamais deux fois).
-- p_end / p_result : fin de partie constatée par le client (mat, pat, répétition, 50 coups, matériel).
create or replace function public.chess_move(p_id uuid, p_ply integer, p_uci text, p_end text default null, p_result text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.chess_games; mover text; opp uuid;
begin
  select * into g from public.chess_games where id = p_id for update;
  if g.id is null or me is null or me not in (g.white, g.black) then raise exception 'not_found'; end if;
  if g.status <> 'active' then raise exception 'closed'; end if;
  if p_ply is distinct from g.ply then raise exception 'stale'; end if;
  mover := case when g.ply % 2 = 0 then 'w' else 'b' end;
  if (mover = 'w' and me <> g.white) or (mover = 'b' and me <> g.black) then raise exception 'not_your_turn'; end if;
  if p_uci !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'bad_move'; end if;
  if p_end is not null then
    if p_end not in ('mate', 'stalemate', 'repetition', 'fifty', 'material') then raise exception 'bad_end'; end if;
    if p_end = 'mate' and p_result is distinct from (case when mover = 'w' then '1-0' else '0-1' end) then raise exception 'bad_end'; end if;
    if p_end <> 'mate' and p_result is distinct from '1/2' then raise exception 'bad_end'; end if;
  end if;
  update public.chess_games set
    moves = case when g.moves = '' then p_uci else g.moves || ' ' || p_uci end,
    ply = g.ply + 1,
    draw_by = case when draw_by = me then draw_by else null end,   -- jouer sans accepter = refuser la nulle proposée
    status = case when p_end is null then 'active' else 'done' end,
    result = case when p_end is null then null else p_result end,
    reason = p_end,
    updated_at = now()
  where id = p_id;
  opp := case when me = g.white then g.black else g.white end;
  perform public.chess_ping(opp, p_id);
  return jsonb_build_object('ply', g.ply + 1, 'status', case when p_end is null then 'active' else 'done' end);
end $$;
revoke all on function public.chess_move(uuid, integer, text, text, text) from public, anon;
grant execute on function public.chess_move(uuid, integer, text, text, text) to authenticated;

-- abandonner (ou refuser la partie tant que l'invité n'a pas joué son premier coup)
create or replace function public.chess_resign(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.chess_games; opp uuid; guest_moved boolean;
begin
  select * into g from public.chess_games where id = p_id for update;
  if g.id is null or me is null or me not in (g.white, g.black) then raise exception 'not_found'; end if;
  if g.status <> 'active' then raise exception 'closed'; end if;
  opp := case when me = g.white then g.black else g.white end;
  guest_moved := (me = g.white and g.ply >= 1) or (me = g.black and g.ply >= 2);
  if me <> g.created_by and not guest_moved then
    update public.chess_games set status = 'declined', reason = 'declined', updated_at = now() where id = p_id;
  else
    update public.chess_games set status = 'done', reason = 'resign', result = case when me = g.white then '0-1' else '1-0' end, draw_by = null, updated_at = now() where id = p_id;
  end if;
  perform public.chess_ping(opp, p_id);
  select * into g from public.chess_games where id = p_id;
  return jsonb_build_object('status', g.status, 'result', g.result, 'reason', g.reason);
end $$;
revoke all on function public.chess_resign(uuid) from public, anon;
grant execute on function public.chess_resign(uuid) to authenticated;

-- nulle : 'offer' (proposer), 'accept' (accepter celle de l'adversaire), 'decline' (refuser) ou 'cancel' (retirer la sienne)
create or replace function public.chess_draw(p_id uuid, p_act text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.chess_games; opp uuid;
begin
  select * into g from public.chess_games where id = p_id for update;
  if g.id is null or me is null or me not in (g.white, g.black) then raise exception 'not_found'; end if;
  if g.status <> 'active' then raise exception 'closed'; end if;
  opp := case when me = g.white then g.black else g.white end;
  if p_act = 'offer' then
    if g.ply < 2 then raise exception 'too_early'; end if;
    if g.draw_by = opp then raise exception 'pending_offer'; end if;
    update public.chess_games set draw_by = me, updated_at = now() where id = p_id;
    perform public.chess_ping(opp, p_id);
  elsif p_act = 'accept' then
    if g.draw_by is distinct from opp then raise exception 'no_offer'; end if;
    update public.chess_games set status = 'done', result = '1/2', reason = 'agreement', draw_by = null, updated_at = now() where id = p_id;
    perform public.chess_ping(opp, p_id);
  elsif p_act in ('decline', 'cancel') then
    update public.chess_games set draw_by = null where id = p_id and draw_by is not null;
  else raise exception 'bad_act';
  end if;
  select * into g from public.chess_games where id = p_id;
  return jsonb_build_object('status', g.status, 'result', g.result, 'reason', g.reason, 'draw_by', g.draw_by);
end $$;
revoke all on function public.chess_draw(uuid, text) from public, anon;
grant execute on function public.chess_draw(uuid, text) to authenticated;

-- mes parties : en cours + 12 dernières terminées, avec le nom et l'avatar de l'adversaire.
-- Ménage au passage (seulement les parties du joueur) : temps écoulé après 30 jours, suppression après 180 jours.
create or replace function public.chess_list()
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); res jsonb;
begin
  if me is null then return '[]'::jsonb; end if;
  update public.chess_games set status = 'done', reason = 'timeout', draw_by = null,
    result = case when ply % 2 = 0 then '0-1' else '1-0' end
  where status = 'active' and me in (white, black) and updated_at < now() - interval '30 days';
  delete from public.chess_games where status <> 'active' and me in (white, black) and updated_at < now() - interval '180 days';
  select coalesce(jsonb_agg(x order by x.active desc, x.updated_at desc), '[]'::jsonb) into res from (
    select g.id, g.white, g.black, g.created_by, g.moves, g.ply, g.status, g.result, g.reason, g.draw_by, g.created_at, g.updated_at,
           (g.status = 'active') as active,
           p.id as opp_id, coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') as opp_name, p.avatar_url as opp_avatar
    from public.chess_games g
    join public.profiles p on p.id = case when g.white = me then g.black else g.white end
    where me in (g.white, g.black)
      and (g.status = 'active' or g.id in (
        select id from public.chess_games where me in (white, black) and status <> 'active' order by updated_at desc limit 12))
  ) x;
  return res;
end $$;
revoke all on function public.chess_list() from public, anon;
grant execute on function public.chess_list() to authenticated;

-- contrôle
select to_regclass('public.chess_games') as table_ok,
       has_function_privilege('authenticated', 'public.chess_move(uuid, integer, text, text, text)', 'execute') as move_ok,
       has_function_privilege('authenticated', 'public.chess_list()', 'execute') as list_ok,
       has_function_privilege('authenticated', 'public.chess_ping(uuid, uuid)', 'execute') as ping_should_be_false;
