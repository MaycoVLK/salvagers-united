-- Arcade (site) : record de la semaine par joueur et par jeu.
-- Une seule ligne par joueur / jeu / semaine, écrite seulement quand le joueur bat son record de la semaine.
-- Semaine = du lundi 00:00 UTC au dimanche.

create table if not exists public.arcade_scores (
  user_id uuid not null references auth.users(id) on delete cascade,
  game    text not null check (game in ('soute', 'pyro', 'contrats')),
  week    date not null,
  score   integer not null check (score >= 0),
  at      timestamptz not null default now(),
  primary key (user_id, game, week)
);
create index if not exists arcade_scores_board on public.arcade_scores (game, week, score desc);
alter table public.arcade_scores enable row level security;
-- personne n'écrit directement : tout passe par arcade_submit ; lecture via arcade_board
revoke all on public.arcade_scores from anon, authenticated;

-- enregistre un score (garde le meilleur de la semaine) ; plafond par jeu contre les scores impossibles
create or replace function public.arcade_submit(p_game text, p_score integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; cap int; best int; rk int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  cap := case p_game when 'soute' then 200000 when 'pyro' then 200000 when 'contrats' then 2000000 else null end;
  if cap is null then raise exception 'bad_game'; end if;
  if p_score is null or p_score < 0 or p_score > cap then raise exception 'bad_score'; end if;
  insert into public.arcade_scores as s (user_id, game, week, score) values (me, p_game, wk, p_score)
    on conflict (user_id, game, week) do update set score = excluded.score, at = now() where s.score < excluded.score;
  select score into best from public.arcade_scores where user_id = me and game = p_game and week = wk;
  select 1 + count(*) into rk from public.arcade_scores where game = p_game and week = wk and score > best;
  return jsonb_build_object('best', best, 'rank', rk);
end $$;
grant execute on function public.arcade_submit(text, integer) to authenticated;

-- classement de la semaine : top 10 + ma place
create or replace function public.arcade_board(p_game text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; top jsonb; mine jsonb; total int;
begin
  if p_game not in ('soute', 'pyro', 'contrats') then raise exception 'bad_game'; end if;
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
  return jsonb_build_object('top', top, 'me', mine, 'total', total, 'week', wk);
end $$;
grant execute on function public.arcade_board(text) to anon, authenticated;

-- contrôle
select to_regclass('public.arcade_scores') as table_ok,
       has_function_privilege('authenticated', 'public.arcade_submit(text, integer)', 'execute') as submit_ok,
       has_function_privilege('anon', 'public.arcade_board(text)', 'execute') as board_ok;
