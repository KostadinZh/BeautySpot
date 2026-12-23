create extension if not exists pgcrypto;
create type public.app_role as enum ('customer', 'owner', 'admin');
create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text not null default '', role public.app_role not null default 'customer', created_at timestamptz not null default now());
create table public.salons (id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade, name text not null, city text not null, area text not null default '', description text not null default '', image_url text, is_approved boolean not null default false, created_at timestamptz not null default now());
create table public.services (id uuid primary key default gen_random_uuid(), salon_id uuid not null references public.salons(id) on delete cascade, name text not null, duration_minutes integer not null check (duration_minutes between 5 and 600), price numeric(8,2) not null check (price >= 0), active boolean not null default true);
create table public.bookings (id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.profiles(id) on delete cascade, service_id uuid not null references public.services(id), starts_at timestamptz not null, status text not null default 'confirmed' check (status in ('pending','confirmed','cancelled','completed')), created_at timestamptz not null default now());
create table public.reviews (id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.profiles(id) on delete cascade, salon_id uuid not null references public.salons(id) on delete cascade, rating smallint not null check (rating between 1 and 5), comment text not null default '', created_at timestamptz not null default now(), unique (customer_id, salon_id));
alter table public.profiles enable row level security;
alter table public.salons enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
create policy "Profiles visible to signed in users" on public.profiles for select to authenticated using (true);
create policy "Users create own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- A user may update profile details, but role changes must be performed by a trusted administrator.
create function public.prevent_profile_role_change() returns trigger language plpgsql as $$
begin
  if new.role <> old.role then
    raise exception 'Profile roles cannot be changed through the client API';
  end if;
  return new;
end;
$$;
create trigger prevent_profile_role_change before update on public.profiles for each row execute function public.prevent_profile_role_change();
create policy "Approved salons are public; owners see own" on public.salons for select using (is_approved or owner_id = auth.uid());
create policy "Owners create own salons" on public.salons for insert to authenticated with check (owner_id = auth.uid() and exists(select 1 from public.profiles p where p.id = auth.uid() and p.role in ('owner','admin')));
create policy "Owners update own salons" on public.salons for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Active services are public" on public.services for select using (active);
create policy "Owners manage services for own salons" on public.services for all to authenticated using (exists(select 1 from public.salons s where s.id = salon_id and s.owner_id = auth.uid())) with check (exists(select 1 from public.salons s where s.id = salon_id and s.owner_id = auth.uid()));
create policy "Customers and owners view related bookings" on public.bookings for select to authenticated using (customer_id = auth.uid() or exists(select 1 from public.services sv join public.salons s on s.id = sv.salon_id where sv.id = service_id and s.owner_id = auth.uid()));
create policy "Customers create own bookings" on public.bookings for insert to authenticated with check (customer_id = auth.uid());
create policy "Customers cancel own bookings" on public.bookings for update to authenticated using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "Reviews are public" on public.reviews for select using (true);
create policy "Customers write own reviews" on public.reviews for insert to authenticated with check (customer_id = auth.uid());
