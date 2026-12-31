-- Lists who may do what in the public schema: RLS, policies, grants, columns,
-- constraints, triggers, functions and realtime. Read-only, and it only looks at
-- the catalog: no table row is read, so no password can end up in the result.
-- Run it before and after a migration to compare.

with tables as (
  select oid, relname::text as name, relkind, relrowsecurity, reloptions
  from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm')
), roles as (
  select oid, rolname::text as name from pg_roles where rolname in ('anon', 'authenticated')
), rules(position, section, object, detail) as (
  select 1, 'rls', name, case
    when relkind in ('v', 'm') then concat_ws(' ', 'view', array_to_string(reloptions, ' '))
    when relrowsecurity then 'on' else 'OFF' end
  from tables
  union all
  select 2, 'policy', tablename::text, concat_ws(' | ', policyname, cmd, permissive, array_to_string(roles, ','),
    'using ' || coalesce(qual, '-'), 'check ' || coalesce(with_check, '-'))
  from pg_policies where schemaname = 'public'
  union all
  select 3, 'grant', t.name, r.name || ': ' || string_agg(
    right_name || case when has_table_privilege(r.oid, t.oid, right_name) then '' else ' (some columns)' end, ', ')
  from tables t cross join roles r cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) right_name
  where has_table_privilege(r.oid, t.oid, right_name)
     or (right_name <> 'DELETE' and has_any_column_privilege(r.oid, t.oid, right_name))
  group by t.name, r.name
  union all
  select 4, 'columns', t.name, string_agg(
    concat_ws(' ', a.attname, format_type(a.atttypid, a.atttypmod), case when a.attnotnull then 'not null' end,
      case when a.attidentity <> '' then 'identity' end, 'default ' || pg_get_expr(d.adbin, d.adrelid)), ', ' order by a.attnum)
  from tables t join pg_attribute a on a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
  group by t.name
  union all
  select 5, 'constraint', t.name, c.conname || ': ' || pg_get_constraintdef(c.oid)
  from tables t join pg_constraint c on c.conrelid = t.oid where c.contype in ('p', 'u', 'f', 'c')
  union all
  select 6, 'trigger', t.name, pg_get_triggerdef(g.oid)
  from tables t join pg_trigger g on g.tgrelid = t.oid where not g.tgisinternal
  union all
  select 7, 'function', p.proname::text, concat_ws(' | ', '(' || pg_get_function_identity_arguments(p.oid) || ')',
    case when p.prosecdef then 'security definer' else 'security invoker' end,
    case when has_function_privilege('anon', p.oid, 'EXECUTE') then 'anon may run it' else 'closed to anon' end)
  from pg_proc p where p.pronamespace = 'public'::regnamespace
  union all
  select 8, 'realtime', tablename::text, pubname::text from pg_publication_tables where schemaname = 'public'
)
select section, object, detail from rules order by position, object, detail;
