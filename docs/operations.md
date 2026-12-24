# Deployment and recovery

BeautySpot currently serves a demonstration catalog and browser-based demo bookings. It has no payment processor, real salon availability, transactional booking backend, AI, public uploads or native app. Do not treat demo bookings as confirmed appointments.

## Configure and deploy

1. Use Node.js 22.12 or newer, run `npm ci`, then `npm run check`.
2. For a fresh staging Supabase project, run `schema.sql`, `upgrade.sql`, `hardening.sql`, `legal.sql`, `sync.sql`, `account-lifecycle.sql`, and `analytics.sql` in that order. Apply `auth-protection.sql` and enable its password verification hook in Authentication > Hooks. Existing projects need a reviewed migration plan and backup first. Do not rerun the initial schema.
   For an existing project, run the read-only `supabase/preflight.sql` first. It returns table, RLS, policy and function permissions without reading customer rows. Table-level grants do not show every column-level grant. Compare the result against the migration files and review the plan in staging before applying changes. The newer `sync.sql`, `hardening.sql` and `account-lifecycle.sql` contain changes that also need review if an earlier version was already applied.
3. Configure the HTTPS project URL and publishable/anon key in the deployment environment. Never put a service-role key in a Vite variable. Configure Auth site URL, redirect allowlist for the exact `/reset-password` URL, email confirmation, SMTP delivery, provider CAPTCHA and Auth rate limits in the Supabase dashboard. Set the Turnstile site key in `VITE_TURNSTILE_SITE_KEY` only after enabling the matching provider. The secret belongs in the provider dashboard.
4. Set `SITE_URL` to the real HTTPS origin at build time and rebuild. Run `NODE_ENV=production` with `TRUST_PROXY=1` behind a trusted TLS proxy or configure `TLS_CERT_FILE` and `TLS_KEY_FILE`. Bind `HOST` and `PORT` to the deployment environment. The proxy must be the only route to the origin and overwrite forwarded headers, including a single client IP in `X-Forwarded-For`. Configure HTTP-to-HTTPS at the edge. For local testing, use `npm run dev` or `npm run build` then `npm start`.
5. Test signup, confirmation, login, reset, deletion, two separate accounts, sync conflicts and email delivery in staging. Revoke test accounts when finished. Do not enable commercial bookings until a real transactional booking service and business details are available.

## Costs and monitoring

The static server limits each client to 120 page requests and 1,200 asset requests per minute per process. It keeps at most 20,000 rate-limit entries. A CDN or distributed edge limiter is needed across instances. Supabase Auth and API traffic bypasses this server, so configure provider limits separately. The optional password hook rejects the fifth invalid attempt for one minute and permits a correct password. Provider IP limits, CAPTCHA and email quotas must be enabled and tested in the dashboard.

The server emits a sanitized event for unexpected HTTP 500 errors. The browser error boundary emits a generic console message. There is no external error tracking service. Set up an approved monitoring destination and alerts without collecting tokens, email addresses or other personal data. Monitor Supabase usage, connection and storage metrics. Check the organization billing page and available spend controls. Supabase's spend cap covers only certain items and does not provide fine-grained budget notifications.

Optional analytics counts only consenting signed-in users' signup and demo-booking events. Guests are excluded. The private rate table allows 60 events per account per UTC day. On subsequent events, rate rows older than seven days and aggregate rows older than 90 days are removed. Arrange scheduled cleanup if a strict retention deadline is required. Review consent records and retention with the operator before enabling this in production. Inspect aggregate counts as a database administrator with `select day, event, count from beautyspot_private.analytics_daily order by day desc, event;`.

## Backup and rollback

Before any migration, record the application commit, export an encrypted database backup and confirm a restore in an isolated staging project. Keep the backup outside the project with restricted access. Database backups do not include Storage objects. Back up any objects separately if introduced.

For a bad app deploy, redeploy the last known compatible commit and its matching configuration. `git log` and the audit checkpoint identify the previous version. The sync migration revokes direct writes, so older clients using upsert will not work against it. Prefer a forward fix or a compatible build. Do not blindly undo RLS or restore over production. For database recovery, pause writes, preserve the current database, restore the chosen backup to an isolated project, verify row counts, auth, RLS and the two-account test, then plan the cutover and reconcile intervening writes with the operator.

In Supabase, inspect Database > Backups for actual availability and retention. Current documentation lists daily backups for paid plans with plan-dependent retention, and recommends regular logical dumps for Free projects. A paid clone or PITR can help test restoration. No hosted backup was inspected or restored during this audit. For a logical test, use the Supabase CLI to dump the source into an encrypted restricted location, restore using the documented procedure into a separate compatible project, and verify data and permissions before any production change.

Official references

- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/clone-project
- https://supabase.com/docs/guides/platform/cost-control
- https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits
