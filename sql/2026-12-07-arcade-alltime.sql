-- Arcade : classement « de tous les temps » en plus de la semaine + plafond Soute relevé + droits de lecture manquants.
-- Rejouable sans risque (or replace / if not exists). À exécuter après 2026-12-06-arcade.sql.
-- Rien de nouveau à stocker : arcade_scores garde déjà le meilleur score de chaque joueur pour chaque semaine,
-- le record de tous les temps est le plus haut de ces lignes.

create index if not exists arcade_scores_user on public.arcade_scores (game, user_id, score desc);

-- enregistrer un score : renvoie le record + le rang de la semaine ET de tous les temps
create or replace function public.arcade_submit(p_game text, p_score integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; cap int; best int; rk int; best_all int; rk_all int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  cap := case p_game when 'soute' then 2000000 when 'pyro' then 5000000 else null end;
  if cap is null then raise exception 'bad_game'; end if;
  if p_score is null or p_score < 0 or p_score > cap then raise exception 'bad_score'; end if;
  insert into public.arcade_scores as s (user_id, game, week, score) values (me, p_game, wk, p_score)
    on conflict (user_id, game, week) do update set score = excluded.score, at = now() where s.score < excluded.score;
  select score into best from public.arcade_scores where user_id = me and game = p_game and week = wk;
  select 1 + count(*) into rk from public.arcade_scores where game = p_game and week = wk and score > best;
  select max(score) into best_all from public.arcade_scores where user_id = me and game = p_game;
  select 1 + count(*) into rk_all from (select max(score) as m from public.arcade_scores where game = p_game group by user_id) x where x.m > best_all;
  return jsonb_build_object('best', best, 'rank', rk, 'best_all', best_all, 'rank_all', rk_all);
end $$;
revoke all on function public.arcade_submit(text, integer) from public, anon;
grant execute on function public.arcade_submit(text, integer) to authenticated;

-- lire le classement : un seul appel renvoie la semaine (top, me, total) et tous les temps (all.top, all.me, all.total)
create or replace function public.arcade_board(p_game text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; top jsonb; mine jsonb; total int; atop jsonb; amine jsonb; atotal int;
begin
  if p_game not in ('soute', 'pyro') then raise exception 'bad_game'; end if;
  with ranked as (
    select s.user_id, s.score, rank() over (order by s.score desc) as rk,
           coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') as name, p.avatar_url as avatar
      from public.arcade_scores s join public.profiles p on p.id = s.user_id
     where s.game = p_game and s.week = wk
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('id', r.user_id, 'name', r.name, 'avatar', r.avatar, 'score', r.score, 'rank', r.rk) order by r.rk, r.name), '[]'::jsonb)
            from ranked r where r.rk <= 10),
         (select jsonb_build_object('rank', r.rk, 'score', r.score) from ranked r where r.user_id = me),
         (select count(*) from ranked)
    into top, mine, total;
  with bests as (
    select user_id, max(score) as score from public.arcade_scores where game = p_game group by user_id
  ), ranked as (
    select b.user_id, b.score, rank() over (order by b.score desc) as rk,
           coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') as name, p.avatar_url as avatar
      from bests b join public.profiles p on p.id = b.user_id
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('id', r.user_id, 'name', r.name, 'avatar', r.avatar, 'score', r.score, 'rank', r.rk) order by r.rk, r.name), '[]'::jsonb)
            from ranked r where r.rk <= 10),
         (select jsonb_build_object('rank', r.rk, 'score', r.score) from ranked r where r.user_id = me),
         (select count(*) from ranked)
    into atop, amine, atotal;
  return jsonb_build_object('top', top, 'me', mine, 'total', total, 'week', wk,
                            'all', jsonb_build_object('top', atop, 'me', amine, 'total', atotal));
end $$;
grant execute on function public.arcade_board(text) to anon, authenticated;

-- duel : même plafond que le solo
create or replace function public.arcade_duel_result(p_id uuid, p_score integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.arcade_duels;
begin
  if p_score is null or p_score < 0 or p_score > 2000000 then raise exception 'bad_score'; end if;
  select * into r from public.arcade_duels where id = p_id;
  if r.id is null or me not in (r.host, r.guest) or r.status not in ('accepted', 'done') then raise exception 'not_found'; end if;
  if me = r.host then update public.arcade_duels set host_score = coalesce(host_score, p_score) where id = p_id;
  else update public.arcade_duels set guest_score = coalesce(guest_score, p_score) where id = p_id; end if;
  update public.arcade_duels set status = 'done' where id = p_id and host_score is not null and guest_score is not null;
  select * into r from public.arcade_duels where id = p_id;
  return jsonb_build_object('host_score', r.host_score, 'guest_score', r.guest_score, 'status', r.status);
end $$;
revoke all on function public.arcade_duel_result(uuid, integer) from public, anon;
grant execute on function public.arcade_duel_result(uuid, integer) to authenticated;

-- droits de lecture manquants (vus dans les logs : erreurs 403 à chaque ouverture de session) :
-- la liste de mes blocages (menu Signaler / Bloquer) et mes duels (bulles de défi dans la messagerie).
-- Les règles RLS existantes limitent déjà la lecture à ses propres lignes.
grant select on public.user_blocks to authenticated;
grant select on public.arcade_duels to authenticated;

-- contrôle : doit renvoyer une clé « all »
select public.arcade_board('soute') ? 'all' as alltime_ok,
       has_table_privilege('authenticated', 'public.user_blocks', 'select') as blocks_ok,
       has_table_privilege('authenticated', 'public.arcade_duels', 'select') as duels_ok;
