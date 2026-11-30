-- =====================================================================
-- COURIERS UNITED · Classement des pilotes, v2 : mêmes chiffres que la carrière
-- Correctif : le classement « Jobbers » ne comptait que les missions faites pour les autres.
-- La carrière (My company, profil) compte aussi les jobs/events que tu as organisés et terminés.
-- Désormais le classement compte exactement la même chose que la carrière :
--   Jobbers   = missions réussies chez les autres + jobs/events organisés et terminés ;
--   Coursiers = livraisons terminées (inchangé : seuls les coursiers avec au moins 1 livraison sont classés).
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create or replace function public.leaderboard_people(p_kind text, p_from timestamptz default null, p_to timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); top jsonb; mine jsonb; total int;
begin
  if p_kind not in ('jobber', 'courier') then raise exception 'bad_kind'; end if;
  with raw as (
    -- mission réussie sur le job de quelqu'un d'autre (+ la récompense)
    select t.taker_id as uid, coalesce(j.reward, 0)::numeric as gain
      from public.job_takers t join public.jobs j on j.id = t.job_id
     where p_kind = 'jobber' and t.status = 'validated' and t.taker_id <> j.poster_id
       and (p_from is null or coalesce(t.updated_at, t.created_at) >= p_from) and (p_to is null or coalesce(t.updated_at, t.created_at) < p_to)
    union all
    -- job ou event organisé et terminé
    select j.poster_id, 0::numeric
      from public.jobs j
     where p_kind = 'jobber' and j.status = 'completed'
       and (p_from is null or coalesce(j.updated_at, j.created_at) >= p_from) and (p_to is null or coalesce(j.updated_at, j.created_at) < p_to)
    union all
    -- livraison terminée (+ la commission)
    select o.courier_id, coalesce(o.commission, 0)::numeric
      from public.orders o
     where p_kind = 'courier' and o.status = 'delivered' and o.courier_id is not null
       and (p_from is null or coalesce(o.updated_at, o.created_at) >= p_from) and (p_to is null or coalesce(o.updated_at, o.created_at) < p_to)
  ), agg as (
    select uid, count(*) as n, sum(gain) as gain from raw group by uid
  ), ranked as (
    select a.uid, a.n, a.gain, rank() over (order by a.n desc, a.gain desc) as rk,
           coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') as name, p.avatar_url as avatar
      from agg a join public.profiles p on p.id = a.uid
  )
  select (select coalesce(jsonb_agg(jsonb_build_object('id', r.uid, 'name', r.name, 'avatar', r.avatar, 'n', r.n, 'gain', r.gain, 'rank', r.rk) order by r.rk, r.name), '[]'::jsonb)
            from ranked r where r.rk <= 20),
         (select jsonb_build_object('rank', r.rk, 'n', r.n) from ranked r where r.uid = me),
         (select count(*) from ranked)
    into top, mine, total;
  return jsonb_build_object('top', top, 'me', mine, 'total', total);
end $$;
grant execute on function public.leaderboard_people(text, timestamptz, timestamptz) to anon, authenticated;

-- contrôle : combien de joueurs sont classés, et combien de coursiers existent au total
select
  (select count(distinct x.uid) from (
     select t.taker_id as uid from public.job_takers t join public.jobs j on j.id = t.job_id where t.status = 'validated' and t.taker_id <> j.poster_id
     union select poster_id from public.jobs where status = 'completed') x)                                   as jobbers_classes,
  (select count(distinct courier_id) from public.orders where status = 'delivered' and courier_id is not null) as coursiers_classes,
  (select count(*) from public.profiles where is_courier)                                                     as coursiers_inscrits,
  (select count(*) from public.orders where status = 'delivered')                                             as livraisons_terminees;
