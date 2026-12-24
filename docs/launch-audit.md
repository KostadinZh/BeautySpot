# BeautySpot launch audit

## Result

The local demo builds and runs without Supabase. It is not ready for a commercial launch. The catalog, prices and bookings are examples. No real appointment is sent to a salon, and no payment is taken. Supabase configuration was empty on this PC. No hosted database, Auth dashboard, billing account or production domain was verified or changed.

The safety checkpoint is `refs/backup/beautyspot-audit-20261225-000519` at `592e725f8acd283dde820f40c47af7b03d8cf066`. It is local to this repository. The audit changes are committed separately.

## Stage reports

| Stage | Work and evidence | Files | Remaining risk |
|---|---|---|---|
| 1 | Public-key guard, RLS/grants, field limits, auth controls, headers and secret scan. Typecheck, lint, tests and build passed. | `src/security.ts`, `src/main.tsx`, `supabase/hardening.sql`, `supabase/auth-protection.sql`, `server/security.mjs`, `vite.config.ts`, lint and scan scripts | Hosted Auth settings, CAPTCHA and SQL deployment need an operator. |
| 2 | Draft Bulgarian legal pages, versioned acceptance, self-declared age gate and storage notice. Checks passed with 16 tests. | `src/legal.tsx`, `supabase/legal.sql`, `docs/legal-review.md`, `src/main.tsx`, `src/style.css` | Operator identity, lawful bases, child policy and legal review are missing. |
| 3 | Prerendered public pages, metadata, canonical URLs, sitemap/robots generation, real 404s, icons and mobile navigation. Checks passed. | `src/catalog.ts`, `src/seo.ts`, `src/usePageMetadata.ts`, `server/prerender.tsx`, `server/start.mjs`, `public/` | No production domain or real-device visual verification. |
| 4 | Draft recovery, Sofia time and DST handling, password reset and guarded account deletion. First run caught an invalid date, then 20 tests passed. | `src/booking.ts`, `src/data.ts`, `src/main.tsx`, `supabase/account-lifecycle.sql` | Hosted email and deletion flows and real OS interruptions remain untested. |
| 5 | Atomic version checks, conflict recovery, bounded server requests, sanitized error handling and recovery runbook. 24 tests, lint, build and dependency audit passed. | `src/useCustomerData.ts`, `supabase/sync.sql`, `server/rate-limit.mjs`, `docs/operations.md` | No hosted load, backup restore or billing verification. |
| 6 | Rechecked all points below. Added database input validation, first-party opt-in event counters, semantic accessibility checks, a local journey test and built-server smoke tests. | `src/analytics.ts`, `supabase/analytics.sql`, `tests/`, `scripts/smoke-build.mjs` and files listed below | Windows browser control stopped because URL policy enforcement was unavailable. No visual browser or real-device test was completed. |

Final status counts by stage are shown below.

| Stage | Done | Not applicable | Left |
|---|---:|---:|---:|
| 1 | 14 | 9 | 7 |
| 2 | 14 | 2 | 8 |
| 3 | 14 | 1 | 6 |
| 4 | 21 | 13 | 8 |
| 5 | 3 | 2 | 3 |
| Total | 66 | 27 | 32 |

## Checklist

**D** means implemented or verified locally for the current demo. **N** means not applicable to the current project. **L** means outstanding or only partly verified. Database changes are local migration files and require staging deployment before they protect a hosted project.

1. **D** Privacy page added as a draft with missing operator details identified.
2. **D** Terms page added and versioned as a draft.
3. **D** Cookie and local-storage information page added.
4. **D** No advertising cookies are loaded. Optional event counting requires opt-in and can be switched off. Reassess consent when providers change.
5. **D** Refund page explains that the demo takes no payments. Paid-service terms need legal review before launch.
6. **D** Removed unnecessary collection from the age check. Only the eligibility declaration is sent.
7. **D** Added optional first-party counters for signed-in signup and demo booking events, off by default.
8. **D** No social or video embeds were found. Optional Turnstile is disclosed.
9. **L** Semantic accessibility checks pass locally. A complete screen-reader and real-device review remains.
10. **D** Images have descriptive alt text or an empty alt when decorative.
11. **L** Improved selected colors and text sizing. Full visual contrast testing remains.
12. **D** Forms use labels, native controls and visible focus styles. Keyboard-only device testing remains part of point 123.
13. **D** Actions have text labels or accessible names.
14. **D** No public user reviews are presented. Local ratings are demo-only.
15. **D** Catalog and prices are clearly marked as examples. Actual business claims still need owner verification.
16. **L** Legal operator, contact and trader details were not supplied.
17. **L** Original Unsplash photo IDs are retained. Individual rights and releases need verification.
18. **L** Bulgarian and EU sources were reviewed. Actual markets and legal obligations need operator and lawyer review.
19. **L** Outstanding privacy, platform, consumer and accessibility risks are documented in `legal-review.md`.
20. **N** No AI generation or AI spend exists.
21. **N** No AI chat or token requests exist.
22. **N** No free trials or payment cards exist.
23. **N** No free credits exist. Signup bot protection is covered by point 41.
24. **N** No profile-picture or file uploads exist.
25. **N** No paid generation or credits exist.
26. **N** No invitation or bulk-email feature exists.
27. **L** Local images have cache headers. A CDN and bandwidth alerts need a hosting decision before public traffic.
28. **N** No AI API or key exists.
29. **L** Supabase Auth email/IP limits and cooldowns must be configured and tested in the hosted dashboard.
30. **D** Build rejects obvious secret or service-role Supabase keys. Only public configuration is bundled.
31. **D** Pattern scan of reachable Git objects and working files found no secrets. This cannot prove every historical secret is absent.
32. **D** Public-key validation and restrictive SQL policies are in place for staging application.
33. **D** RLS is enabled in the SQL for user and private tables, including the private counters and password-attempt table. Hosted application is pending.
34. **L** HTTPS and managed database protection need hosting verification. Browser session tokens and demo cache use local storage and are readable by scripts on the origin.
35. **D** Public page shells contain no private records. Supabase authenticates requests and RLS or checked functions protect private data.
36. **L** Two simulated PostgreSQL identities could not read or modify each other's records. A real two-account hosted browser test remains.
37. **D** Protected roles and approval fields are restricted. Demo sync uses an authenticated, version-checked function.
38. **L** Supabase's browser client uses local storage for sessions. HttpOnly cookies would require a server-managed session design and deployment review.
39. **D** Passwords are handled by Supabase Auth. The app does not store them.
40. **L** A five-failure, one-minute account hook is provided. Enable it and configure provider IP limits in the dashboard.
41. **L** Turnstile is wired for signup, login and reset. The provider key and Supabase CAPTCHA configuration are missing.
42. **D** Client database access uses Supabase query parameters and typed RPC arguments. No user-built SQL strings were found.
43. **D** The sync RPC validates types, lengths, dates and values. Auth input is validated in the UI and by Supabase; configure provider password rules.
44. **D** React escapes text. No raw HTML rendering of user content was found.
45. **N** No file-upload endpoint exists.
46. **D** Private queries select only needed fields and RLS limits account data.
47. **D** The Node server and Vite provide CSP, frame, MIME, referrer and permissions headers.
48. **D** Production server supports TLS or a trusted HTTPS proxy, redirects and HSTS. Actual hosting configuration is pending.
49. **D** Full `npm audit` reported zero vulnerabilities. Major upgrades for Vite, its React plugin, TypeScript and Lucide were not made during this audit.
50. **D** Public pages contain prerendered HTML with real headings and text.
51. **D** Public navigation and service choices have real links.
52. **L** Search Console requires the actual domain and owner verification.
53. **D** An HTTPS `SITE_URL` build generates a sitemap and references it in robots.txt. A test-origin build passed.
54. **D** Public production builds are indexable when configured. Unconfigured builds deliberately block indexing.
55. **D** The Node server returns a real 404 for unknown paths.
56. **D** Canonicals and host/trailing-slash redirects are implemented. The edge must redirect HTTP to HTTPS.
57. **D** Public pages and known private routes have distinct titles and descriptions.
58. **L** Responsive layouts and mobile navigation are present. Real mobile rendering remains unverified.
59. **D** The configured homepage includes truthful WebSite structured data. No fictional business schema is asserted.
60. **L** Caching, local fonts and split bundles help loading. No real Core Web Vitals measurement was possible.
61. **L** Demo copy is labelled as such. Real salon claims and image rights require source verification.
62. **N** No verified local business identity or address was supplied. A Google Business Profile cannot be claimed from demo data.
63. **N** No checkout or payment integration exists.
64. **D** Signup has a synchronous double-submit guard. Supabase owns account uniqueness. Hosted email deduplication remains untested.
65. **D** Required email input and Auth validation reject blank or invalid addresses.
66. **L** The UI rejects blank passwords and requires 8–128 characters. Set the same minimum in hosted Auth.
67. **N** There is no username field. Display names accept Unicode and are length-limited.
68. **N** Apple sign-in is not integrated.
69. **D** Booking drafts resume after reopening. Account creation is handled by the Auth trigger transaction.
70. **D** Notifications are optional. Denial leaves the core journey usable and explains the browser setting.
71. **D** Name and demo editor fields have length limits. Sync payload limits are enforced in SQL.
72. **D** No uploads exist. Offline sync keeps a local copy and offers retry or conflict review.
73. **D** Auth has a busy guard and sync has a timeout. Drafts are preserved across reloads.
74. **L** Responsive layout and stored drafts avoid resetting on resize. Rotation on a real phone was not tested.
75. **L** Relative text sizing and flexible layouts were improved. Largest OS text settings need device testing.
76. **D** Bulgarian is the only supported interface language. The document declares Bulgarian and uses the default left-to-right layout.
77. **L** Light and dark themes exist. Automated semantic checks do not verify all dark-mode contrast.
78. **D** Appointment times use Europe/Sofia. Tests cover winter, summer and the spring DST gap.
79. **L** Narrow layouts and scrollable date choices are implemented. Foldable and split-screen hardware were not tested.
80. **D** Versioned writes reject stale updates and present a conflict choice. Local database and hook tests passed.
81. **D** A recent-authentication deletion function removes demo account data by cascade. Real business records block self-deletion for review.
82. **N** No ban, moderation or payment identity system exists.
83. **D** Double-submit guards and atomic version comparisons protect demo writes. Real stock, bookings and charges are not implemented.
84. **D** The catalog uses local data, with zero database queries before and after. Account load uses one read and one write RPC per save. No hosted query plan was measured.
85. **L** Sanitized server errors and a browser error boundary exist. External tracking and alert delivery need an approved destination.
86. **N** No application-owned slow jobs exist. Supabase handles Auth emails.
87. **D** The runbook covers compatible app rollback and isolated database recovery. No destructive migration was run.
88. **L** Added useful indexes and bounded server requests. Hosted connection, storage, slow-query and load metrics need inspection.
89. **N** No payment or provider webhooks exist.
90. **L** Backup and isolated restore instructions are documented. Hosted backup availability, retention and restore have not been verified.
91. **D** A real 404 includes search and links to the home and booking pages.
92. **D** Landing has a clear catalog action. The demo journey from catalog to booking and deletion passed in React integration tests.
93. **D** Public pages have Open Graph titles and descriptions. Image previews are included where available with a configured domain.
94. **D** SVG, ICO and 192/512 PNG icons were added.
95. **D** Mobile navigation and a safe-area-aware sticky catalog action are implemented.
96. **D** Demo booking success, empty states, Auth busy/error feedback and sync conflict states are present.
97. **L** Opt-in signup and demo-booking counters passed local database and consent tests. A real hosted event and dashboard verification remain. No purchase or contact event exists.
98. **L** No real contact details or contact delivery service were provided. Do not publish placeholder contacts.
99. **N** No native permission APIs. Browser notification denial is handled.
100. **D** Browser safe-area insets are used for fixed mobile controls. Physical notch testing remains.
101. **L** Flexible CSS and relative text sizes are present. Dynamic Type and OS text scaling need real-device checks.
102. **N** No native push notifications. Browser reminders work only while the page is open.
103. **N** No native app versions. Web deployment compatibility and data recovery are covered by versioned sync.
104. **D** Browser permission guidance avoids hard-coded OS settings paths.
105. **D** Notification permission is requested only after the user enables reminders.
106. **L** Email/password and reset flows are implemented. Hosted Auth and email delivery need testing. No Apple or Google login is present.
107. **D** Responsive CSS uses flexible grids and narrow-screen layouts.
108. **D** Reduced-motion preferences are respected. Device performance has not been measured.
109. **N** No native minimum OS setting exists. Browser compatibility still needs device testing.
110. **D** Booking choices are saved locally as drafts and cleared after success.
111. **N** No email-code or SMS-code entry form exists. Password reset uses an email link.
112. **N** No video playback or recording exists.
113. **N** No biometric login exists.
114. **D** No background upload or timer-dependent booking exists. Browser reminders are best effort while open.
115. **N** No audio or video recording exists.
116. **D** Ordinary tab interruptions do not reset stored booking drafts.
117. **D** Fixed mobile controls account for safe-area insets and page padding. Real keyboard overlap testing remains.
118. **N** No audio playback exists.
119. **D** Booking drafts and local demo data persist across reloads when browser storage is available.
120. **L** Supabase handles session refresh. Offline data is preserved, but expired-session recovery needs hosted testing.
121. **N** No public uploads or posts exist. Add complaint and moderation procedures before enabling them.
122. **L** A neutral month/year self-declaration is shown. It can be bypassed and does not verify age. A lawyer must decide the child-access and parental flow.
123. **L** No accessibility overlay is used. Axe semantic tests passed on three pages. Human screen-reader and visual testing remain.
124. **D** Unticked terms acceptance links to the versioned documents. SQL records the version, account and server time for new signups.
125. **N** No subscription or recurring payment exists. Reassess cancellation rules before introducing one.

## Verification

- `npm run check` runs TypeScript, ESLint, Vitest, the production build and a built-server smoke test.
- The final run passed 32 tests across 10 files. The built-server smoke test passed for 11 public pages, private routes and 404 responses.
- PGlite runs the SQL with simulated Supabase roles and users. It tests cross-account access, role escalation, stale writes, input limits, acceptance, deletion and analytics quotas. It is not a hosted Supabase test or a true multi-connection load test.
- React Testing Library exercises the local demo booking journey, duplicate submit, search, favorites and theme. Axe checks semantic accessibility on the landing, account and privacy pages. Color contrast was disabled in jsdom because it cannot render the page.
- A build with a reserved `.invalid` test origin verified canonical markup, WebSite schema and sitemap output. The normal local build was restored afterward.
- `npm audit` reported zero vulnerabilities. `node scripts/scan-secrets.mjs` found no matching secrets in the inspected text blobs and working files. The scan is pattern-based and skips binary files.

## Limits set

- Static server per process and client IP per minute — 120 page requests, 1,200 asset requests, 20,000 stored limiter entries. Use a trusted edge limiter across instances.
- Optional password hook — five invalid attempts, one-minute cooldown. A valid password remains usable. Hosted IP and email limits are separate.
- Password UI — 8–128 characters, at least one non-whitespace character. Hosted Auth must enforce its own rule.
- Sync — 100 bookings, 100 favorites, 65,536 bytes of booking JSON and 12,000 bytes of favorites. Names are limited to 70 characters. Each write checks the current version.
- Analytics — opt-in only, 60 events per account per UTC day. Only signup and demo booking event names are accepted. Cleanup occurs on subsequent events for rate rows older than seven days and aggregate rows older than 90 days.

## Changed files

- Application — `src/main.tsx`, `src/booking.ts`, `src/data.ts`, `src/useCustomerData.ts`, `src/security.ts`, `src/catalog.ts`, `src/legal.tsx`, `src/seo.ts`, `src/usePageMetadata.ts`, `src/analytics.ts`, `src/style.css`.
- Database — `supabase/hardening.sql`, `supabase/auth-protection.sql`, `supabase/legal.sql`, `supabase/sync.sql`, `supabase/account-lifecycle.sql`, `supabase/analytics.sql`.
- Server and build — `server/prerender.tsx`, `server/rate-limit.mjs`, `server/security.d.mts`, `server/security.mjs`, `server/start.mjs`, `vite.config.ts`, `index.html`, `public/favicon.svg`, `public/favicon.ico`, `public/icon-192.png`, `public/icon-512.png`.
- Checks — `tests/accessibility.test.tsx`, `tests/analytics.test.ts`, `tests/booking.test.ts`, `tests/customerData.test.ts`, `tests/database.test.ts`, `tests/http.test.ts`, `tests/journey.test.tsx`, `tests/rate-limit.test.ts`, `tests/security.test.ts`, `tests/storage.test.ts`, `scripts/make-icons.mjs`, `scripts/scan-secrets.mjs`, `scripts/smoke-build.mjs`.
- Setup and reports — `eslint.config.js`, `package.json`, `package-lock.json`, `.env.example`, `README.md`, `docs/launch-audit.md`, `docs/legal-review.md`, `docs/operations.md`.

## Manual actions before launch

1. **Supabase** — identify the actual project and plan. Back up and restore into an isolated staging project before applying reviewed migrations in the order in `operations.md`. Configure Auth password rules, email confirmation, SMTP, redirect URLs, CAPTCHA and IP limits. Enable the password hook. Test two real accounts, reset, deletion, sync conflicts and email delivery. Verify encryption, region, processor terms and retention.
2. **Billing and monitoring** — inspect organization usage, spend controls and backup retention. Set budget alerts with the hosting and billing providers. Set up sanitized error alerts and scheduled retention cleanup. Test a restore and record the result. Supabase spend caps do not cover every charge.
3. **Domain and Google** — supply the actual HTTPS origin as `SITE_URL`, rebuild, configure TLS and trusted proxy headers, then verify the domain in Search Console and submit `/sitemap.xml`. Claim a Google Business Profile only for a real eligible business using verified details.
4. **Legal and business** — provide real operator and contact details, review Bulgarian/EU obligations with a lawyer, verify photo rights and the child-access policy, and decide whether the demo will become a real booking marketplace. No payment, refund or subscription terms should be invented.
5. **Device checks** — run the two-account test in separate browser sessions, keyboard and screen-reader testing, mobile zoom/rotation, dark mode and interruption tests. Measure Core Web Vitals on the deployed site.
6. **Secrets** — no exposed credential was identified by the pattern scan, so no specific rotation is evidenced. If a secret ever appeared outside the scanned Git objects, revoke it at its provider and replace it. Never send a service-role key to the browser.
