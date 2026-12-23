# BeautySpot

React + TypeScript web application for discovering beauty salons and booking appointments. The interface and demo data are in Bulgarian.

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build`, then `npm run preview`.

## Supabase setup

Create a free Supabase project. Run `supabase/schema.sql`, then run `supabase/upgrade.sql` in the SQL Editor. Copy `.env.example` to `.env.local`, set the project URL and publishable (anon) key, then restart Vite. Never put a service-role key in the browser app.

Supabase Auth powers email and password registration and login. For signed-in accounts, appointment history and favourites sync through the `customer_data` table after the upgrade migration is applied. Guest data remains in browser localStorage. If that table is unavailable or access is denied, the profile page reports that history is local. Salon listings and the owner dashboard still use seeded/demo data and localStorage; they are not yet a multi-owner production service.

## Features

- Separate pages for salon discovery, each salon profile, booking, saved bookings, account/profile settings, and the salon dashboard.
- Search by salon, neighborhood, or service; city/category filters and name/price sorting.
- Salon profiles show sample service menus, prices, opening hours, location, and gallery images.
- Booking selection updates a summary and stores a clearly labelled demo booking in the browser; signed-in history can sync to Supabase after migration setup.
- Light and dark themes, cookie/local-storage preference controls, optional email/password accounts, browser notifications while the page is open, post-visit demo ratings, and `.ics` calendar export that can be imported into Google Calendar.
- The salon dashboard demonstrates local schedule, price, and cancellation controls. Those changes do not update a shared Supabase salon record.
- Responsive layouts for desktop and small mobile screens, with keyboard focus styles, rounded surfaces, and reduced-motion support.
- The catalog currently contains fictional demo salons, sample prices, images, and appointment slots. It does not claim verified businesses, reviews, or real-time availability.

## Technology notes for the diploma project

React provides reusable UI components and state-driven updates. TypeScript describes salon and booking data to catch mismatches during development. Vite serves the development app and creates production assets. Supabase supplies PostgreSQL, row-level security, and email/password authentication. `supabase/schema.sql` creates the core tables and `supabase/upgrade.sql` adds hours and account history storage. Demo booking availability is not checked against a live salon calendar, owner changes are local, and notification delivery is not scheduled in the background. A production rollout still needs live salon/service queries, conflict-safe booking writes, owner role onboarding, and a server-side email/push reminder service.

## References

- React TypeScript: https://react.dev/learn/typescript
- Vite guide: https://vite.dev/guide/
- Supabase docs: https://supabase.com/docs
- MDN Web Storage: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API
