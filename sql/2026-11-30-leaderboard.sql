-- =====================================================================
-- COURIERS UNITED · Classement des pilotes (page « Classement »)
-- Jobbers : missions réussies (participation validée sur le job de quelqu'un d'autre).
-- Coursiers : livraisons terminées.
-- Renvoie le top 20 de la période + la place du joueur connecté. Seuls le pseudo et l'avatar sortent.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

create or replace function public.leaderboard_people(p_kind text, p_from timestamptz default null, p_to timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); top jsonb; mine jsonb; total int;
begin
  if p_kind not in ('jobber', 'courier') then raise exception 'bad_kind'; end if;
  with raw as (
    select t.taker_id as uid, coalesce(j.reward, 0)::numeric as gain
      from public.job_takers t join public.jobs j on j.id = t.job_id
     where p_kind = 'jobber' and t.status = 'validated'
       and t.taker_id <> j.poster_id and t.taker_id is distinct from j.cohost_id
       and (p_from is null or t.updated_at >= p_from) and (p_to is null or t.updated_at < p_to)
    union all
    select o.courier_id, coalesce(o.commission, 0)::numeric
      from public.orders o
     where p_kind = 'courier' and o.status = 'delivered' and o.courier_id is not null
       and (p_from is null or o.updated_at >= p_from) and (p_to is null or o.updated_at < p_to)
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
