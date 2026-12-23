-- BeautySpot follow-up migration. Safe to run once after schema.sql.
create table if not exists public.salon_hours (
  salon_id uuid not null references public.salons(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  opens_at time,
  closes_at time,
  is_closed boolean not null default false,
  primary key (salon_id, day_of_week),
  check (is_closed or (opens_at is not null and closes_at is not null and closes_at > opens_at))
);

create table if not exists public.customer_data (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  bookings jsonb not null default '[]'::jsonb,
  favorites text[] not null default '{}',
  reviews jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.salon_hours enable row level security;
alter table public.customer_data enable row level security;

drop policy if exists "Users read own customer data" on public.customer_data;
create policy "Users read own customer data" on public.customer_data for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users insert own customer data" on public.customer_data;
create policy "Users insert own customer data" on public.customer_data for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users update own customer data" on public.customer_data;
create policy "Users update own customer data" on public.customer_data for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Salon hours are public for approved salons" on public.salon_hours;
create policy "Salon hours are public for approved salons" on public.salon_hours for select using (
  exists(select 1 from public.salons s where s.id = salon_id and (s.is_approved or s.owner_id = auth.uid()))
);
drop policy if exists "Owners manage own salon hours" on public.salon_hours;
create policy "Owners manage own salon hours" on public.salon_hours for all to authenticated using (
  exists(select 1 from public.salons s where s.id = salon_id and s.owner_id = auth.uid())
) with check (
  exists(select 1 from public.salons s where s.id = salon_id and s.owner_id = auth.uid())
);

create or replace function public.handle_new_beautyspot_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name, role)
  values(new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_beautyspot_user_created on auth.users;
create trigger on_beautyspot_user_created after insert on auth.users
for each row execute function public.handle_new_beautyspot_user();

drop policy if exists "Customers cancel own bookings" on public.bookings;
create policy "Customers cancel own bookings" on public.bookings for update to authenticated
using (customer_id = auth.uid() and status in ('pending','confirmed')) with check (customer_id = auth.uid() and status = 'cancelled');
drop policy if exists "Salon owners update own bookings" on public.bookings;
create policy "Salon owners update own bookings" on public.bookings for update to authenticated
using (status in ('pending','confirmed') and exists(select 1 from public.services sv join public.salons s on s.id = sv.salon_id where sv.id = service_id and s.owner_id = auth.uid()))
with check (status in ('cancelled','completed') and exists(select 1 from public.services sv join public.salons s on s.id = sv.salon_id where sv.id = service_id and s.owner_id = auth.uid()));
revoke update on public.bookings from authenticated;
grant update (status) on public.bookings to authenticated;

drop policy if exists "Customers write own reviews" on public.reviews;
drop policy if exists "Customers review completed visits" on public.reviews;
create policy "Customers review completed visits" on public.reviews for insert to authenticated with check (
  customer_id = auth.uid() and exists(
    select 1 from public.bookings b
    join public.services sv on sv.id = b.service_id
    where b.customer_id = auth.uid() and sv.salon_id = salon_id
      and b.status = 'completed' and b.starts_at < now()
  )
);
