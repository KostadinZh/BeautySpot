# Vercel test hosting

BeautySpot is configured for Vercel's Vite static hosting. The build prerenders public pages, serves a Bulgarian 404 page for unknown URLs, and rewrites only supported application routes. Vercel serves the static output over HTTPS with the security headers in `vercel.json`. The local Node server and its per-process rate limiter do not run on this hosting setup. Supabase still enforces database permissions and must have its own Auth limits configured.

## First test deployment

1. In Vercel, choose **Add New → Project**, connect GitHub and import `KostadinZh/BeautySpot`. Select the repository root. The framework should be Vite, the install command `npm ci`, the build command `npm run build:vercel`, and the output directory `dist`.
2. Leave `SITE_URL` and Supabase variables unset for the first demo. No real accounts or production database are needed for browsing and local demo bookings. The first import targets Production. After import, use **Deployments → Create Deployment** and select the `test-host` branch to deploy the prepared configuration as a Preview. Alternatively, push a new commit to that branch after connecting GitHub.
3. Open the deployment URL shown by Vercel. Check the home page, a salon page, a booking page, `/profile`, a refresh on each, and a nonexistent URL. The nonexistent URL should return HTTP 404. Demo bookings stay in the browser and do not reserve real appointments.

Preview builds have noindex metadata and a restrictive `robots.txt` even if `SITE_URL` is set. A build without `SITE_URL` also stays unindexed. Keep `SITE_URL` unset for all test deployments. Use Vercel Deployment Protection if the test site should be private, subject to your plan's available options. No paid plan is required by this configuration.

## Optional authentication testing

Use a separate staging Supabase project. In Vercel **Settings → Environment Variables**, set the following for the **Preview** environment only and redeploy

- `VITE_SUPABASE_URL` to the staging HTTPS project URL.
- `VITE_SUPABASE_ANON_KEY` to its publishable or legacy anon key.
- `ALLOW_PREVIEW_SUPABASE` to `1`.
- `VITE_TURNSTILE_SITE_KEY` only when the matching CAPTCHA provider is configured in staging Supabase Auth.

Preview builds reject Supabase settings without the explicit opt-in. The opt-in does not verify that a project is staging. Never use a secret or service-role key in `VITE_` variables. Do not copy the production project into test environments. Configure the staging Auth site URL and redirect allowlist for the exact preview URL and its `/reset-password` path. Email delivery and CAPTCHA require separate provider configuration. Test two staging accounts before launch.

If the Supabase project uses a custom domain, update the `connect-src` policy in `vercel.json` to include only the required HTTPS and WebSocket origins, then test again. The default policy permits `*.supabase.co` and Cloudflare Turnstile.

## Later production setup

Set `SITE_URL` to the actual HTTPS domain only when ready for public indexing, then rebuild the production deployment. Configure production Auth redirects and provider limits separately. The demo catalog and bookings are still local demonstrations. A real booking service, verified business details and launch review remain necessary.

Official references

- https://vercel.com/docs/frameworks/frontend/vite
- https://vercel.com/docs/project-configuration/vercel-json
- https://vercel.com/docs/environment-variables
- https://vercel.com/docs/routing/custom-404-pages
