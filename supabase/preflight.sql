-- Read-only. Run in the SQL Editor before any migration on an existing project.
-- This reports schema metadata only. It never reads customer rows or secrets.
with expected(name) as (
  values ('profiles'), ('salons'), ('services'), ('bookings'), ('reviews'),
    ('salon_hours'), ('customer_data'), ('terms_acceptances')
), tables as (
  select e.name, c.oid is not null as exists_in_public,
    coalesce(c.relrowsecurity, false) as rls_enabled,
    coalesce(c.relforcerowsecurity, false) as rls_forced,
    case when c.oid is not null then has_table_privilege('anon', c.oid, 'SELECT') end as anon_select,
    case when c.oid is not null then has_table_privilege('authenticated', c.oid, 'INSERT') end as authenticated_insert,
    case when c.oid is not null then has_table_privilege('authenticated', c.oid, 'UPDATE') end as authenticated_update
  from expected e
  left join pg_namespace n on n.nspname = 'public'
  left join pg_class c on c.relnamespace = n.oid and c.relname = e.name and c.relkind in ('r','p')
), policies as (
  select schemaname, tablename, policyname, cmd, roles
  from pg_policies where schemaname in ('public', 'beautyspot_private')
    and (tablename in (select name from expected) or schemaname = 'beautyspot_private')
), functions as (
  select p.proname as name, pg_get_function_identity_arguments(p.oid) as arguments,
    p.prosecdef as security_definer,
    has_function_privilege('anon', p.oid, 'EXECUTE') as anon_execute,
    has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_execute
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in (
    'save_customer_data', 'delete_own_account', 'record_beautyspot_event',
    'beautyspot_password_check', 'record_beautyspot_acceptance', 'handle_new_beautyspot_user'
  )
)
select jsonb_build_object(
  'tables', coalesce((select jsonb_agg(to_jsonb(t) order by t.name) from tables t), '[]'::jsonb),
  'policies', coalesce((select jsonb_agg(to_jsonb(p) order by p.tablename, p.policyname) from policies p), '[]'::jsonb),
  'functions', coalesce((select jsonb_agg(to_jsonb(f) order by f.name) from functions f), '[]'::jsonb)
) as beautyspot_preflight;
