-- Organisations, 4e lot : l'ordre du jour.
-- Un message par organisation (titre, texte, photo de couverture), écrit par le chef ou un officier,
-- affiché au QG et sur le dashboard des membres. Il reste en place jusqu'à ce qu'on le change ou qu'on le retire.
-- À lancer après 2026-12-23-organisations.sql et -2.sql. Peut être relancé sans risque. Ne modifie aucune fonction existante.

create table if not exists public.org_briefs (
  org_id     uuid primary key references public.orgs(id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 70),
  body       text check (body is null or char_length(body) <= 600),
  cover_url  text,
  cover_x    smallint not null default 50 check (cover_x between 0 and 100),
  cover_y    smallint not null default 50 check (cover_y between 0 and 100),
  author_id  uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
-- table fermée : tout passe par les deux fonctions
alter table public.org_briefs enable row level security;
revoke all on public.org_briefs from public, anon, authenticated;

-- lire : l'ordre du jour de MON organisation, sinon null
create or replace function public.org_brief()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('title', b.title, 'body', b.body, 'cover', b.cover_url, 'x', b.cover_x, 'y', b.cover_y, 'at', b.updated_at,
           'by', coalesce(nullif(p.rsi_handle, ''), p.discord_username), 'avatar', p.avatar_url)
    from public.org_members m
    join public.orgs o on o.id = m.org_id and o.deleted_at is null
    join public.org_briefs b on b.org_id = m.org_id
    left join public.profiles p on p.id = b.author_id
   where m.user_id = auth.uid()
$$;

-- écrire (chef et officiers) ; sans titre ni texte : retire l'ordre du jour
create or replace function public.org_brief_set(p_title text default null, p_body text default null, p_cover text default null, p_x int default 50, p_y int default 50)
returns jsonb language plpgsql security definer set search_path = public, cu_private as $$
declare me uuid := auth.uid(); v_org uuid; t text; b text;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select m.org_id into v_org from public.org_members m join public.orgs o on o.id = m.org_id and o.deleted_at is null
   where m.user_id = me and m.role in ('owner', 'officer');
  if v_org is null then raise exception 'org_not_allowed'; end if;
  t := nullif(left(regexp_replace(trim(coalesce(p_title, '')), '\s+', ' ', 'g'), 70), '');
  -- les retours à la ligne restent, une ligne vide au plus entre deux paragraphes
  b := nullif(left(trim(both E' \n' from regexp_replace(regexp_replace(replace(coalesce(p_body, ''), E'\r', ''), '[ \t]+', ' ', 'g'), E' ?\n ?(\n ?)+', E'\n\n', 'g')), 600), '');
  if t is null and b is null then delete from public.org_briefs where org_id = v_org; return null; end if;
  if t is null then raise exception 'org_brief_title'; end if;
  if not cu_private.org_logo_ok(p_cover) then raise exception 'org_bad_cover'; end if;
  insert into public.org_briefs as x (org_id, title, body, cover_url, cover_x, cover_y, author_id, updated_at)
  values (v_org, t, b, nullif(p_cover, ''), greatest(0, least(100, coalesce(p_x, 50))), greatest(0, least(100, coalesce(p_y, 50))), me, now())
  on conflict (org_id) do update set title = excluded.title, body = excluded.body, cover_url = excluded.cover_url, cover_x = excluded.cover_x, cover_y = excluded.cover_y, author_id = excluded.author_id, updated_at = now();
  return public.org_brief();
end $$;

revoke all on function public.org_brief(), public.org_brief_set(text, text, text, int, int) from public, anon;
grant execute on function public.org_brief(), public.org_brief_set(text, text, text, int, int) to authenticated;

notify pgrst, 'reload schema';
