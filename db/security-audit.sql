-- Read-only audit for the intended Supabase project. No table modifications,
-- storage modifications, user data exports, or privilege changes.
BEGIN READ ONLY;

-- RLS and effective table grants, including inherited and PUBLIC privileges.
SELECT n.nspname AS schema_name,
       c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced,
       r.rolname AS role_name,
       has_table_privilege(r.oid, c.oid, 'SELECT') AS can_select,
       has_table_privilege(r.oid, c.oid, 'INSERT') AS can_insert,
       has_table_privilege(r.oid, c.oid, 'UPDATE') AS can_update,
       has_table_privilege(r.oid, c.oid, 'DELETE') AS can_delete,
       r.rolbypassrls AS role_bypasses_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN pg_roles r
WHERE n.nspname IN ('public','storage')
  AND c.relkind IN ('r','p')
  AND r.rolname IN ('anon','authenticated','service_role')
ORDER BY n.nspname, c.relname, r.rolname;

-- Policies are configuration metadata, not row contents.
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname IN ('public','storage')
ORDER BY schemaname, tablename, policyname;

-- List bucket visibility without listing or reading any stored objects.
SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
ORDER BY id;

-- Only check whether the demo account exists, never return its password hash.
SELECT EXISTS (
    SELECT 1 FROM public.admins WHERE lower(email) = 'admin@example.com'
) AS demo_admin_exists;

ROLLBACK;
