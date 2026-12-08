-- =====================================================================
-- Couriers United · Échecs — partie de test pour les admins (contre soi-même, on joue les deux couleurs)
-- Part de la définition de chess_new créée aujourd'hui (sql/2026-12-08-chess.sql) ; seul changement :
--   un admin peut se choisir comme adversaire (pas de message ni de notification dans ce cas).
-- chess_move / chess_resign / chess_list n'ont pas besoin de changer (le trait alterne blancs / noirs, c'est le même joueur).
-- =====================================================================

-- la règle « blancs ≠ noirs » de la table est retirée : c'est chess_new qui contrôle désormais (admin seulement)
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.chess_games'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%white <> black%'
  loop
    execute format('alter table public.chess_games drop constraint %I', c);
  end loop;
end $$;

create or replace function public.chess_new(p_opp uuid, p_color text default 'random')
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); gid uuid; w uuid; b uuid; mid uuid; c text := coalesce(p_color, 'random');
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_opp is null or not exists (select 1 from public.profiles where id = p_opp) then raise exception 'bad_guest'; end if;
  if p_opp = me and not exists (select 1 from public.profiles where id = me and role = 'admin') then raise exception 'bad_guest'; end if;
  if (select count(*) from public.chess_games where created_by = me and created_at > now() - interval '10 minutes') >= 6 then raise exception 'too_many'; end if;
  if (select count(*) from public.chess_games where status = 'active' and me in (white, black)) >= 30 then raise exception 'too_many_games'; end if;
  if c = 'random' then c := case when random() < .5 then 'white' else 'black' end; end if;
  if c = 'white' then w := me; b := p_opp; else w := p_opp; b := me; end if;
  insert into public.chess_games (white, black, created_by) values (w, b, me) returning id into gid;
  if p_opp <> me then
    insert into public.direct_messages (sender_id, recipient_id, content)
      values (me, p_opp, '::chess::' || jsonb_build_object('id', gid)::text) returning id into mid;
    insert into public.notifications (user_id, category, ref_id) values (p_opp, 'direct_message', mid);
  end if;
  return jsonb_build_object('id', gid, 'white', w, 'black', b);
end $$;
revoke all on function public.chess_new(uuid, text) from public, anon;
grant execute on function public.chess_new(uuid, text) to authenticated;

-- contrôle : aucune règle « white <> black » restante
select count(*) as regle_restante from pg_constraint
where conrelid = 'public.chess_games'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%white <> black%';
