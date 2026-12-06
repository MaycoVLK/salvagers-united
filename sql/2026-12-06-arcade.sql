-- Arcade de bord (site) : classement de la semaine + duels en direct sur « Soute ».
-- Rejouable sans risque (if not exists / or replace / drop … if exists).

-- ---------- classement : 1 ligne par joueur / jeu / semaine, écrite seulement quand le joueur bat son record ----------
create table if not exists public.arcade_scores (
  user_id uuid not null references auth.users(id) on delete cascade,
  game    text not null,
  week    date not null,
  score   integer not null check (score >= 0),
  at      timestamptz not null default now(),
  primary key (user_id, game, week)
);
alter table public.arcade_scores drop constraint if exists arcade_scores_game_check;
delete from public.arcade_scores where game not in ('soute', 'pyro');
alter table public.arcade_scores add constraint arcade_scores_game_check check (game in ('soute', 'pyro'));
create index if not exists arcade_scores_board on public.arcade_scores (game, week, score desc);
alter table public.arcade_scores enable row level security;
revoke all on public.arcade_scores from anon, authenticated;

create or replace function public.arcade_submit(p_game text, p_score integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; cap int; best int; rk int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  cap := case p_game when 'soute' then 200000 when 'pyro' then 5000000 else null end;
  if cap is null then raise exception 'bad_game'; end if;
  if p_score is null or p_score < 0 or p_score > cap then raise exception 'bad_score'; end if;
  insert into public.arcade_scores as s (user_id, game, week, score) values (me, p_game, wk, p_score)
    on conflict (user_id, game, week) do update set score = excluded.score, at = now() where s.score < excluded.score;
  select score into best from public.arcade_scores where user_id = me and game = p_game and week = wk;
  select 1 + count(*) into rk from public.arcade_scores where game = p_game and week = wk and score > best;
  return jsonb_build_object('best', best, 'rank', rk);
end $$;
revoke all on function public.arcade_submit(text, integer) from public, anon;
grant execute on function public.arcade_submit(text, integer) to authenticated;

create or replace function public.arcade_board(p_game text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); wk date := (date_trunc('week', now() at time zone 'utc'))::date; top jsonb; mine jsonb; total int;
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
  return jsonb_build_object('top', top, 'me', mine, 'total', total, 'week', wk);
end $$;
grant execute on function public.arcade_board(text) to anon, authenticated;

-- ---------- duels (Soute) : l'invitation arrive dans la messagerie ; la partie elle-même passe en temps réel (aucune écriture pendant le jeu) ----------
create table if not exists public.arcade_duels (
  id          uuid primary key default gen_random_uuid(),
  game        text not null default 'soute' check (game in ('soute')),
  host        uuid not null references public.profiles(id) on delete cascade,
  guest       uuid not null references public.profiles(id) on delete cascade,
  seed        integer not null default floor(random() * 2000000000)::int,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'done')),
  host_score  integer,
  guest_score integer,
  created_at  timestamptz not null default now()
);
create index if not exists arcade_duels_host on public.arcade_duels (host, created_at desc);
alter table public.arcade_duels enable row level security;
revoke insert, update, delete on public.arcade_duels from anon, authenticated;
drop policy if exists "duels_read_own" on public.arcade_duels;
create policy "duels_read_own" on public.arcade_duels for select to authenticated using (auth.uid() in (host, guest));

-- défier un joueur : crée le duel + le message dans sa messagerie (refusé si l'un a bloqué l'autre, via dm_block_guard)
create or replace function public.arcade_duel_invite(p_guest uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); did uuid; sd int; mid uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_guest is null or p_guest = me then raise exception 'bad_guest'; end if;
  if not exists (select 1 from public.profiles where id = p_guest) then raise exception 'bad_guest'; end if;
  if (select count(*) from public.arcade_duels where host = me and created_at > now() - interval '10 minutes') >= 6 then raise exception 'too_many'; end if;
  insert into public.arcade_duels (host, guest) values (me, p_guest) returning id, seed into did, sd;
  insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, p_guest, '::duel::' || jsonb_build_object('id', did, 'g', 'soute')::text) returning id into mid;
  insert into public.notifications (user_id, category, ref_id) values (p_guest, 'direct_message', mid);
  return jsonb_build_object('id', did, 'seed', sd);
end $$;
revoke all on function public.arcade_duel_invite(uuid) from public, anon;
grant execute on function public.arcade_duel_invite(uuid) to authenticated;

-- relever / refuser (l'invité) : valable 15 minutes ; si accepté, l'hôte reçoit un message pour rejoindre la salle
create or replace function public.arcade_duel_answer(p_id uuid, p_ok boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.arcade_duels; mid uuid;
begin
  select * into r from public.arcade_duels where id = p_id;
  if r.id is null or r.guest <> me then raise exception 'not_found'; end if;
  if r.status = 'pending' and r.created_at < now() - interval '15 minutes' then raise exception 'expired'; end if;
  if r.status = 'pending' then
    update public.arcade_duels set status = case when p_ok then 'accepted' else 'declined' end where id = p_id;
    if p_ok then
      insert into public.direct_messages (sender_id, recipient_id, content)
        values (me, r.host, '::duelok::' || jsonb_build_object('id', r.id)::text) returning id into mid;
      insert into public.notifications (user_id, category, ref_id) values (r.host, 'direct_message', mid);
    end if;
  elsif r.status = 'declined' or (r.status = 'done' and p_ok) then raise exception 'closed';
  end if;
  return jsonb_build_object('id', r.id, 'seed', r.seed, 'host', r.host,
    'name', (select coalesce(nullif(rsi_handle, ''), discord_username, '?') from public.profiles where id = r.host));
end $$;
revoke all on function public.arcade_duel_answer(uuid, boolean) from public, anon;
grant execute on function public.arcade_duel_answer(uuid, boolean) to authenticated;

-- fin de partie : chacun enregistre son score ; le duel est terminé quand les deux sont là
create or replace function public.arcade_duel_result(p_id uuid, p_score integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.arcade_duels;
begin
  if p_score is null or p_score < 0 or p_score > 200000 then raise exception 'bad_score'; end if;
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

-- contrôle
select to_regclass('public.arcade_scores') as scores_ok, to_regclass('public.arcade_duels') as duels_ok,
       has_function_privilege('authenticated', 'public.arcade_duel_invite(uuid)', 'execute') as invite_ok,
       has_function_privilege('anon', 'public.arcade_board(text)', 'execute') as board_ok;
