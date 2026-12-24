# BeautySpot

BeautySpot is a Bulgarian-language salon discovery and demo booking application built with React, TypeScript, Vite and optional Supabase Auth and customer-data sync.

## Run on Windows

Install Node.js 22.12 or newer. From this folder, double-click `start-BeautySpot.cmd`, or run

```powershell
npm ci
npm run dev
```

Open the address printed by Vite, usually http://127.0.0.1:5173/. Keep the terminal open while using the site. Press Ctrl+C to stop the server. Demo browsing and bookings work without Supabase.

## Supabase setup

For a new Supabase project, run `supabase/schema.sql` and then `supabase/upgrade.sql` in the SQL Editor. The first file is intended for a fresh database. If the project already has these tables, check which migration has already been applied before running it.

Copy `.env.example` to `.env.local` and fill in the project URL and publishable (or legacy anon) key

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY
```

Restart Vite after editing the file. Configure the Supabase Auth site URL to match the local address and complete email confirmation if enabled. Keep the local environment file out of Git. Do not use a service-role key in the browser app.

Signed-in customers can sync demo bookings and favorites through `customer_data`. Guest data stays in the browser. The first account without a cloud record receives the current guest data. Existing cloud records are loaded for returning accounts. Pending local changes can be retried from the profile if sync fails.

## Checks

```powershell
npm run check
```

This runs TypeScript checks, automated tests and the production build. To preview the build, run `npm run preview` after building.

## Features and limits

- Search, filter and sort the demo salon catalog, inspect services and save favorites.
- Choose a demo appointment, review local booking history and export an .ics calendar file.
- The local slot picker respects the displayed opening hours, past times and overlapping bookings in the current customer's data.
- The demo salon dashboard edits local hours and prices and displays bookings for the selected salon.
- Light and dark themes, local preferences and browser reminders are available. Reminders run only while the page is open.
- Salon listings and dashboard changes are stored locally. Bookings are not sent to real salons and availability is not shared across customers. A production rollout needs a shared salon catalog, conflict-safe booking writes, owner onboarding and a server-side reminder service.

The included salon images are local copies of the Unsplash image URLs used by the original project. Their photo identifiers are preserved in the filenames. The interface falls back to system fonts if Google Fonts is unavailable.
