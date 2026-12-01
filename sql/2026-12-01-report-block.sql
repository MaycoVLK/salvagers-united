-- =====================================================================
-- COURIERS UNITED · Signaler un joueur + Bloquer un joueur
-- - Signaler : le signalement arrive directement aux admins (message dans leur messagerie + liste dans Gestion).
-- - Bloquer : plus aucun message possible entre les deux joueurs, dans un sens comme dans l'autre.
-- À lancer dans Supabase > SQL Editor. Ré-exécutable sans risque.
-- =====================================================================

-- ---------- blocages ----------
create table if not exists public.user_blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
alter table public.user_blocks enable row level security;
drop policy if exists "blocks_read_own" on public.user_blocks;
create policy "blocks_read_own" on public.user_blocks for select to authenticated using (blocker = auth.uid());

create or replace function public.block_user(p_user uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_user is null or p_user = me then raise exception 'bad_user'; end if;
  if exists (select 1 from public.profiles where id = p_user and role = 'admin') then raise exception 'cannot_block_admin'; end if;
  insert into public.user_blocks (blocker, blocked) values (me, p_user) on conflict do nothing;
  return 'ok';
end $$;
revoke all on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

create or replace function public.unblock_user(p_user uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  delete from public.user_blocks where blocker = auth.uid() and blocked = p_user;
  return 'ok';
end $$;
revoke all on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

-- aucun message entre deux joueurs dont l'un a bloqué l'autre
create or replace function public.dm_block_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.user_blocks
              where (blocker = new.recipient_id and blocked = new.sender_id)
                 or (blocker = new.sender_id and blocked = new.recipient_id)) then
    raise exception 'blocked' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists dm_block_guard on public.direct_messages;
create trigger dm_block_guard before insert on public.direct_messages for each row execute function public.dm_block_guard();

-- ---------- signalements ----------
create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references public.profiles(id) on delete set null,
  target uuid references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  context text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  handled_by uuid,
  handled_at timestamptz
);
alter table public.user_reports enable row level security;   -- lecture uniquement via les fonctions admin
create index if not exists user_reports_open on public.user_reports (status, created_at desc);

create or replace function public.report_user(p_user uuid, p_reason text, p_details text default null, p_context text default null)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); rid uuid; a record; mid uuid; nm text; tn text;
  r text := left(trim(coalesce(p_reason, '')), 40); dt text := left(trim(coalesce(p_details, '')), 800);
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if p_user is null or p_user = me then raise exception 'bad_user'; end if;
  if r = '' then raise exception 'reason_required'; end if;
  if (select count(*) from public.user_reports where reporter = me and created_at > now() - interval '1 hour') >= 5 then raise exception 'too_many'; end if;
  insert into public.user_reports (reporter, target, reason, details, context) values (me, p_user, r, nullif(dt, ''), left(p_context, 120)) returning id into rid;
  select coalesce(nullif(rsi_handle, ''), discord_username, '?') into tn from public.profiles where id = p_user;
  -- chaque admin le reçoit dans sa messagerie (le signalant ne voit pas ces messages)
  for a in select id from public.profiles where role = 'admin' and id <> me loop
    insert into public.direct_messages (sender_id, recipient_id, content)
    values (me, a.id, '::report::' || jsonb_build_object('id', rid, 't', p_user, 'tn', tn, 'r', r, 'd', dt)::text)
    returning id into mid;
    insert into public.notifications (user_id, category, ref_id) values (a.id, 'direct_message', mid);
  end loop;
  return 'ok';
end $$;
revoke all on function public.report_user(uuid, text, text, text) from public, anon;
grant execute on function public.report_user(uuid, text, text, text) to authenticated;

create or replace function public.admin_reports(p_status text default 'open')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role = 'admin') then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(x order by x.created_at desc) from (
    select r.id, r.reason, r.details, r.context, r.status, r.created_at, r.target, r.reporter,
           coalesce(nullif(t.rsi_handle, ''), t.discord_username, '?') as target_name, t.avatar_url as target_avatar,
           coalesce(nullif(p.rsi_handle, ''), p.discord_username, '?') as reporter_name,
           (select count(*) from public.user_reports z where z.target = r.target) as target_total
      from public.user_reports r
      left join public.profiles t on t.id = r.target
      left join public.profiles p on p.id = r.reporter
     where p_status is null or r.status = p_status
     order by r.created_at desc limit 100) x), '[]'::jsonb);
end $$;
revoke all on function public.admin_reports(text) from public, anon;
grant execute on function public.admin_reports(text) to authenticated;

create or replace function public.admin_report_close(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role = 'admin') then raise exception 'not_allowed'; end if;
  update public.user_reports set status = 'closed', handled_by = me, handled_at = now() where id = p_id;
  return 'ok';
end $$;
revoke all on function public.admin_report_close(uuid) from public, anon;
grant execute on function public.admin_report_close(uuid) to authenticated;
