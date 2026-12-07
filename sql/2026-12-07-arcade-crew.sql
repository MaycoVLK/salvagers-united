-- Arcade : « Assaut au sol » en équipage (1 à 4 joueurs dans le même char).
-- Invitations dans la messagerie + classement par taille d'équipage (solo, duo, à 3, à 4), semaine et tous les temps.
-- La partie elle-même ne touche pas la base (connexion directe entre joueurs). Rejouable sans risque.

-- ---------- invitation : message dans la messagerie (refusé si l'un a bloqué l'autre, via dm_block_guard) ----------
create or replace function public.arcade_crew_invite(p_guest uuid, p_room uuid, p_game text default 'assaut')
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mid uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_game not in ('assaut') then raise exception 'bad_game'; end if;
  if p_guest is null or p_guest = me or p_room is null then raise exception 'bad_guest'; end if;
  if not exists (select 1 from public.profiles where id = p_guest) then raise exception 'bad_guest'; end if;
  if (select count(*) from public.direct_messages where sender_id = me and content like '::crew::%' and created_at > now() - interval '10 minutes') >= 12 then raise exception 'too_many'; end if;
  insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, p_guest, '::crew::' || jsonb_build_object('id', p_room, 'g', p_game, 'h', me)::text) returning id into mid;
  insert into public.notifications (user_id, category, ref_id) values (p_guest, 'direct_message', mid);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.arcade_crew_invite(uuid, uuid, text) from public, anon;
grant execute on function public.arcade_crew_invite(uuid, uuid, text) to authenticated;

-- ---------- scores d'équipage : 1 ligne par équipage (mêmes joueurs) / jeu / semaine, gardée seulement si elle bat le record ----------
create table if not exists public.arcade_crew_scores (
  team    text not null,                 -- identifiants des membres triés, séparés par des virgules
  game    text not null check (game in ('assaut')),
  size    smallint not null check (size between 1 and 4),
  week    date not null,
  members uuid[] not null,               -- dans l'ordre des postes (pilote d'abord)
  score   integer not null check (score >= 0),
  at      timestamptz not null default now(),
  primary key (team, game, week)
);
create index if not exists arcade_crew_board on public.arcade_crew_scores (game, size, week, score desc);
create index if not exists arcade_crew_members on public.arcade_crew_scores using gin (members);
alter table public.arcade_crew_scores enable row level security;
revoke all on public.arcade_crew_scores from anon, authenticated;

-- envoyé par le pilote (l'hôte) en fin de partie, ou par le joueur seul
create or replace function public.arcade_crew_submit(p_game text, p_members uuid[], p_score integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; n int; tm text; best int; rk int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_game not in ('assaut') then raise exception 'bad_game'; end if;
  if p_score is null or p_score < 0 or p_score > 5000000 then raise exception 'bad_score'; end if;
  n := coalesce(array_length(p_members, 1), 0);
  if n < 1 or n > 4 or not (me = any(p_members)) then raise exception 'bad_crew'; end if;
  if (select count(distinct x) from unnest(p_members) x) <> n then raise exception 'bad_crew'; end if;
  if (select count(*) from public.profiles where id = any(p_members)) <> n then raise exception 'bad_crew'; end if;
  select string_agg(x::text, ',' order by x::text) into tm from unnest(p_members) x;
  insert into public.arcade_crew_scores as s (team, game, size, week, members, score) values (tm, p_game, n, wk, p_members, p_score)
    on conflict (team, game, week) do update set score = excluded.score, members = excluded.members, at = now() where s.score < excluded.score;
  select score into best from public.arcade_crew_scores where team = tm and game = p_game and week = wk;
  select 1 + count(*) into rk from public.arcade_crew_scores where game = p_game and size = n and week = wk and score > best;
  return jsonb_build_object('best', best, 'rank', rk, 'size', n);
end $$;
revoke all on function public.arcade_crew_submit(text, uuid[], integer) from public, anon;
grant execute on function public.arcade_crew_submit(text, uuid[], integer) to authenticated;

-- classement : pour chaque taille (s1..s4), la semaine et tous les temps ; « name » = pseudos de l'équipage
create or replace function public.arcade_crew_board(p_game text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; out jsonb := jsonb_build_object('week', wk); n int; wj jsonb; aj jsonb;
begin
  if p_game not in ('assaut') then raise exception 'bad_game'; end if;
  for n in 1..4 loop
    with rows as (
      select s.team, s.members, s.score from public.arcade_crew_scores s where s.game = p_game and s.size = n and s.week = wk
    ), ranked as (
      select r.*, rank() over (order by r.score desc) as rk,
             (select string_agg(coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), ' · ' order by array_position(r.members, p.id)) from public.profiles p where p.id = any(r.members)) as name
        from rows r
    )
    select jsonb_build_object(
      'top', coalesce((select jsonb_agg(jsonb_build_object('id', x.team, 'name', x.name, 'score', x.score, 'rank', x.rk, 'mine', me = any(x.members)) order by x.rk, x.name) from ranked x where x.rk <= 10), '[]'::jsonb),
      'me', (select jsonb_build_object('rank', x.rk, 'score', x.score) from ranked x where me = any(x.members) order by x.score desc limit 1),
      'total', (select count(*) from ranked)) into wj;
    with bests as (
      select distinct on (s.team) s.team, s.members, s.score from public.arcade_crew_scores s where s.game = p_game and s.size = n order by s.team, s.score desc
    ), ranked as (
      select b.*, rank() over (order by b.score desc) as rk,
             (select string_agg(coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?'), ' · ' order by array_position(b.members, p.id)) from public.profiles p where p.id = any(b.members)) as name
        from bests b
    )
    select jsonb_build_object(
      'top', coalesce((select jsonb_agg(jsonb_build_object('id', x.team, 'name', x.name, 'score', x.score, 'rank', x.rk, 'mine', me = any(x.members)) order by x.rk, x.name) from ranked x where x.rk <= 10), '[]'::jsonb),
      'me', (select jsonb_build_object('rank', x.rk, 'score', x.score) from ranked x where me = any(x.members) order by x.score desc limit 1),
      'total', (select count(*) from ranked)) into aj;
    out := out || jsonb_build_object('s' || n, jsonb_build_object('week', wj, 'all', aj));
  end loop;
  return out;
end $$;
grant execute on function public.arcade_crew_board(text) to anon, authenticated;

-- contrôle
select to_regclass('public.arcade_crew_scores') as table_ok,
       public.arcade_crew_board('assaut') ? 's4' as board_ok,
       has_function_privilege('authenticated', 'public.arcade_crew_invite(uuid, uuid, text)', 'execute') as invite_ok;
