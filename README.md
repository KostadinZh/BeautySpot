# BeautySpot

React + TypeScript web application for discovering beauty salons and booking appointments. The interface and demo data are in Bulgarian.

## Run locally

```bash
npm install
npm run dev
```

Production build: `npm run build`, then `npm run preview`.

## Supabase setup

Create a free Supabase project. Run `supabase/schema.sql` in its SQL Editor. Copy `.env.example` to `.env.local`, set the project URL and publishable (anon) key, then restart Vite.

The current interface runs in demo mode with browser localStorage and seeded salons. The SQL file prepares a Supabase PostgreSQL schema with row-level security and customer, owner, and admin roles; this starter UI does not yet read or write Supabase data or implement sign-in. Never put a service role key in a browser app. Connect Supabase Auth and queries before treating it as a multi-user deployment.

## Features

- Separate pages for salon discovery, each salon profile, booking, saved demo bookings, and salon owner demo onboarding.
- Search by salon, neighborhood, or service; city/category filters and name/price sorting.
- Salon profiles show sample service menus, prices, opening hours, location, and gallery images.
- Booking selection updates a summary and stores demo bookings in this browser.
- Responsive layouts for desktop and small mobile screens, with keyboard focus styles and reduced-motion support.
- The catalog currently contains fictional demo salons, sample prices, images, and appointment slots. It does not claim verified businesses, reviews, or real-time availability.

## Technology notes for the diploma project

React provides reusable UI components and state-driven updates. TypeScript describes salon and booking data to catch mismatches during development. Vite serves the development app and creates production assets. Supabase is the selected PostgreSQL and authentication platform; `supabase/schema.sql` provides a secured database starting point, while this version's running demo uses browser local storage. Add Supabase Auth integration, availability validation and booking conflict prevention before multi-user deployment.

## References

- React TypeScript: https://react.dev/learn/typescript
- Vite guide: https://vite.dev/guide/
- Supabase docs: https://supabase.com/docs
- MDN Web Storage: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API
