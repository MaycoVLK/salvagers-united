-- Optimisation du 31/12/2026. Ne change aucun droit : les mêmes joueurs voient et modifient les mêmes lignes.
-- À lancer en une fois dans l'éditeur SQL. Peut être relancé sans risque.
begin;
set local search_path = public;

-- 1. Règles en double : une autre règle de la même table donne déjà exactement ce droit
drop policy if exists "resource_requests_select_open"          on public.resource_requests;      -- cu_rr_select + cu_resource_requests_public_read
drop policy if exists "resource_requests_insert_own"           on public.resource_requests;      -- cu_rr_insert
drop policy if exists "resource_requests_update_own"           on public.resource_requests;      -- cu_rr_update
drop policy if exists "resource_requests_delete_own"           on public.resource_requests;      -- cu_rr_delete
drop policy if exists "sellers update own inquiries"           on public.marketplace_inquiries;  -- seller can update own listing inquiries
drop policy if exists "couriers can view pending orders"       on public.orders;                 -- Coursiers et admin voient tout
drop policy if exists "admin can delete any courier achievement" on public.courier_achievements; -- admin can manage achievements
drop policy if exists "admin can delete any seller achievement"  on public.seller_achievements;  -- seller or admin can reset achievements

-- 2. « Qui est connecté ? » demandé une fois par requête, et plus une fois par ligne lue.
--    Part de la définition actuelle de chaque règle : seul auth.uid() devient (select auth.uid()).
do $$
declare p record; q text; c text; n int := 0;
begin
  for p in select tablename, policyname, qual, with_check from pg_policies where schemaname = 'public' loop
    q := replace(regexp_replace(p.qual,       '\(\s*select auth\.uid\(\) as uid\)', '@@', 'gi'), 'auth.uid()', '@@');
    c := replace(regexp_replace(p.with_check, '\(\s*select auth\.uid\(\) as uid\)', '@@', 'gi'), 'auth.uid()', '@@');
    q := replace(q, '@@', '(select auth.uid())');
    c := replace(c, '@@', '(select auth.uid())');
    if coalesce(p.qual, '') || coalesce(p.with_check, '') !~ 'auth\.uid\(\)' then continue; end if;
    execute format('alter policy %I on public.%I', p.policyname, p.tablename)
      || case when q is null then '' else ' using (' || q || ')' end
      || case when c is null then '' else ' with check (' || c || ')' end;
    n := n + 1;
  end loop;
  raise notice '% règles relues', n;
end $$;

-- 3. Fonctions des anciens jeux d'arcade (retirés du site le 30/12/2026), que plus rien n'appelle.
--    Les scores des joueurs ne sont pas touchés (tables arcade_scores, arcade_duels, arcade_crew_scores).
drop function if exists public.arcade_board(text);
drop function if exists public.arcade_crew_board(text);
drop function if exists public.arcade_crew_invite(uuid, uuid, text);
drop function if exists public.arcade_crew_submit(text, uuid[], integer);
drop function if exists public.arcade_duel_answer(uuid, boolean);
drop function if exists public.arcade_duel_invite(uuid);
drop function if exists public.arcade_duel_result(uuid, integer);
drop function if exists public.arcade_submit(text, integer);

commit;

-- 4. Journal des tâches automatiques : jamais vidé depuis le 30/11 (35 000 lignes, 6 Mo sur 32). On garde 7 jours.
delete from cron.job_run_details where start_time < now() - interval '7 days';
select cron.schedule('cu-cron-menage', '17 4 * * *', $$delete from cron.job_run_details where start_time < now() - interval '7 days'$$);

notify pgrst, 'reload schema';

-- Contrôle : 0 règle à relire, 0 fonction d'arcade
select (select count(*) from pg_policies where schemaname = 'public'
          and regexp_replace(coalesce(qual, '') || coalesce(with_check, ''), '\(\s*select auth\.uid\(\) as uid\)', '', 'gi') ~ 'auth\.uid\(\)') as regles_a_relire,
       (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'arcade%') as fonctions_arcade,
       (select count(*) from cron.job_run_details) as lignes_journal;
