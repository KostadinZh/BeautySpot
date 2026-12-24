-- Apply after schema.sql and upgrade.sql. Review and test in a staging project first.
begin;

-- Trigger functions are not client RPCs. Triggers continue to invoke them.
revoke all on function public.handle_new_beautyspot_user() from public, anon, authenticated;
revoke all on function public.prevent_profile_role_change() from public, anon, authenticated;

-- Profiles are private. The auth trigger creates them.
drop policy if exists "Profiles visible to signed in users" on public.profiles;
drop policy if exists "Users create own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
create policy "Read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Update own profile name" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Ownership alone must never grant the ability to approve a salon.
revoke update on public.salons from authenticated;
grant update (name, city, area, description, image_url) on public.salons to authenticated;
revoke insert on public.salons from authenticated;
-- The original insert policy references private profiles. Owner onboarding requires a trusted backend.
drop policy if exists "Owners create own salons" on public.salons;

-- No live booking API exists yet. Block direct client writes to the real booking tables.
drop policy if exists "Customers create own bookings" on public.bookings;
drop policy if exists "Customers cancel own bookings" on public.bookings;
drop policy if exists "Salon owners update own bookings" on public.bookings;
revoke insert, update, delete on public.bookings from anon, authenticated;
revoke insert, update, delete on public.reviews from anon, authenticated;
drop policy if exists "Customers review completed visits" on public.reviews;
-- Public reviews may contain customer identifiers and unmoderated text.
drop policy if exists "Reviews are public" on public.reviews;
revoke select on public.reviews from anon, authenticated;

-- Public services must belong to an approved salon.
drop policy if exists "Active services are public" on public.services;
create policy "Approved active services are public" on public.services for select using (
  active and exists(select 1 from public.salons s where s.id = salon_id and s.is_approved)
);

-- Bound the client-owned demo cache. NOT VALID preserves existing rows for review.
revoke all on public.customer_data from anon, authenticated;
grant select, insert, update on public.customer_data to authenticated;
alter table public.customer_data add constraint customer_data_size_limit check (
  jsonb_typeof(bookings) = 'array' and jsonb_array_length(bookings) <= 100
  and octet_length(bookings::text) <= 65536
  and cardinality(favorites) <= 100 and octet_length(favorites::text) <= 12000
  and jsonb_typeof(reviews) = 'object' and octet_length(reviews::text) <= 16384
) not valid;
alter table public.profiles add constraint profile_name_length check (char_length(full_name) <= 70) not valid;
alter table public.salons add constraint salon_text_lengths check (
  char_length(name) between 1 and 70 and char_length(city) <= 70
  and char_length(area) <= 50 and char_length(description) <= 2000
) not valid;
alter table public.services add constraint service_name_length check (char_length(name) between 1 and 70) not valid;

create index if not exists services_salon_id_idx on public.services(salon_id);
create index if not exists bookings_customer_id_idx on public.bookings(customer_id);
create index if not exists bookings_service_id_idx on public.bookings(service_id);
create index if not exists salons_owner_id_idx on public.salons(owner_id);
commit;
