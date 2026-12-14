-- Routes Couriers United : quand un membre prend une route d'achat-revente, ce qu'il va acheter (terminal, ressource, SCU)
-- est noté pendant 90 minutes. Le calcul des routes des autres membres retire ces SCU du stock : deux membres ne sont plus
-- envoyés vider le même terminal. « Terminer » (ou une nouvelle route) remplace ou efface ce qui était noté.
-- Rien n'est lisible directement : deux fonctions seulement (noter ses achats, lire les totaux des autres, sans nom).
-- Ré-exécutable. Les lignes de plus d'un jour sont effacées au passage.

create table if not exists public.trade_claims (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  terminal_id integer not null check (terminal_id > 0),
  commodity   text not null check (char_length(btrim(commodity)) between 1 and 60),
  scu         integer not null check (scu between 1 and 100000),
  created_at  timestamptz not null default now()
);
create index if not exists trade_claims_recent_idx on public.trade_claims (created_at);
create index if not exists trade_claims_user_idx on public.trade_claims (user_id);

alter table public.trade_claims enable row level security;
revoke all on public.trade_claims from anon, authenticated;

-- noter ses achats (remplace ceux d'avant) ; un tableau vide efface tout. 12 lignes au plus.
create or replace function public.trade_claim_set(p_rows jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 12 then
    raise exception 'bad_claims' using errcode = '22023';
  end if;
  delete from public.trade_claims where user_id = v_uid or created_at < now() - interval '1 day';
  insert into public.trade_claims (user_id, terminal_id, commodity, scu)
  select v_uid, (r->>'t')::int, btrim(r->>'c'), least(greatest(round((r->>'q')::numeric)::int, 1), 100000)
  from jsonb_array_elements(p_rows) r
  where (r->>'t') ~ '^[0-9]{1,9}$' and coalesce(btrim(r->>'c'), '') <> '' and char_length(btrim(r->>'c')) <= 60
    and (r->>'q') ~ '^[0-9]+(\.[0-9]+)?$';
end $$;

-- ce que les AUTRES membres ont pris ces 90 dernières minutes, en totaux par terminal et ressource (aucun nom)
create or replace function public.trade_claims_recent()
returns table (terminal_id integer, commodity text, scu integer)
language sql stable security definer set search_path = public as $$
  select c.terminal_id, c.commodity, sum(c.scu)::int
  from public.trade_claims c
  where c.created_at > now() - interval '90 minutes' and c.user_id is distinct from auth.uid()
  group by c.terminal_id, c.commodity
$$;

revoke all on function public.trade_claim_set(jsonb) from public, anon;
revoke all on function public.trade_claims_recent() from public, anon;
grant execute on function public.trade_claim_set(jsonb) to authenticated;
grant execute on function public.trade_claims_recent() to authenticated;
