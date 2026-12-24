# Supabase deployment record

The provided production project was linked to the local Supabase CLI. The local `.env.local` contains the project URL and publishable key only. It is ignored by Git. Never use a secret or service-role key in a `VITE_` variable.

Before applying changes, a read-only preflight confirmed that the base schema and upgrade were present, all application tables had RLS enabled, the newer hardening functions were absent, and the checked application tables and Auth users were empty. A logical export of the `public` and `auth` schemas and their data was encrypted using Windows DPAPI for the current Windows user and saved outside the repository in `%LOCALAPPDATA%\BeautySpotBackups`. The encrypted files were checked for decryptability. This is not a full platform backup or a tested database restore. Storage objects and platform settings are not included.

The following reviewed files were applied in one database transaction, in this order

1. `supabase/hardening.sql`
2. `supabase/legal.sql`
3. `supabase/sync.sql`
4. `supabase/account-lifecycle.sql`
5. `supabase/auth-protection.sql`
6. `supabase/analytics.sql`

The original `schema.sql` and `upgrade.sql` were already present and were not rerun. These scripts were applied directly with the CLI database query command. They are not recorded as versioned Supabase migrations. Do not blindly run `db push` or rerun the scripts against production. Reconcile migration history in an isolated environment before adopting a migration workflow.

Afterward, the read-only preflight confirmed RLS on all eight application tables, no anonymous SELECT on those tables, and restricted execution of the new functions. The public Auth settings endpoint was reachable and an anonymous profiles request returned HTTP 401. The local typecheck, lint, 35 automated tests, production build and smoke checks passed. The build was also checked with the real local public configuration. No real accounts were created or used for end-to-end testing.

The password hook function exists in the database but still needs to be enabled in Supabase Auth Hooks. CAPTCHA, email delivery, redirect URLs, billing controls and hosted backup retention remain dashboard settings to verify. Test authentication, account deletion and cross-account isolation with two real test accounts in staging before launch. See `docs/operations.md` for recovery guidance.
