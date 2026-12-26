-- =====================================================================
-- COURIERS UNITED · Audit des droits de la base (LECTURE SEULE : ne modifie rien)
-- À lancer dans Supabase > SQL Editor, puis copier le résultat à Claude.
-- =====================================================================
select * from (
  select 1 as n, 'TABLE SANS RLS' as sujet, c.relname::text as objet, 'à corriger'::text as detail
    from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
     and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))
  union all
  select 2, 'VUE', c.relname::text, 'security_invoker=' || coalesce((select 'oui' where 'security_invoker=true' = any (c.reloptions) or 'security_invoker=on' = any (c.reloptions)), 'non')
    from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'public' and c.relkind in ('v', 'm') and has_table_privilege('anon', c.oid, 'select')
  union all
  select 3, 'RÈGLE ' || p.cmd, p.schemaname || '.' || p.tablename || ' · ' || p.policyname,
         array_to_string(p.roles, ',') || ' | lit : ' || coalesce(p.qual, '-') || ' | écrit : ' || coalesce(p.with_check, '-')
    from pg_policies p where p.schemaname in ('public', 'storage') and (p.cmd <> 'SELECT' or p.tablename in ('profiles', 'orders', 'direct_messages', 'notifications', 'marketplace_inquiries', 'resource_offers', 'blueprint_requests', 'funnel_events', 'order_removals', 'objects'))
  union all
  select 4, 'FONCTION SANS search_path', f.oid::regprocedure::text, 'security definer'
    from pg_proc f join pg_namespace s on s.oid = f.pronamespace
   where s.nspname in ('public', 'cu_private') and f.prosecdef and not exists (select 1 from unnest(coalesce(f.proconfig, '{}')) x where x like 'search_path=%')
  union all
  select 5, 'FONCTION OUVERTE AUX VISITEURS', f.oid::regprocedure::text, 'security definer, anon'
    from pg_proc f join pg_namespace s on s.oid = f.pronamespace
   where s.nspname = 'public' and f.prosecdef and f.prorettype <> 'trigger'::regtype and has_function_privilege('anon', f.oid, 'execute')
  union all
  select 6, 'COLONNES DE profiles', case when has_column_privilege('anon', 'public.profiles', a.attname, 'select') then 'visiteurs' else 'connectés' end, string_agg(a.attname, ', ' order by a.attnum)
    from pg_attribute a where a.attrelid = 'public.profiles'::regclass and a.attnum > 0 and not a.attisdropped
     and has_column_privilege('authenticated', 'public.profiles', a.attname, 'select') group by 3
  union all
  select 7, 'DÉCLENCHEUR', t.tgrelid::regclass::text || ' · ' || t.tgname, pg_get_triggerdef(t.oid)
    from pg_trigger t where not t.tgisinternal and t.tgrelid in ('public.profiles'::regclass, 'public.orders'::regclass)
  union all
  select 8, 'STOCKAGE', b.id, 'public=' || b.public || ' taille max=' || coalesce(b.file_size_limit::text, 'aucune') || ' types=' || coalesce(array_to_string(b.allowed_mime_types, ','), 'tous')
    from storage.buckets b
) x order by n, objet;
