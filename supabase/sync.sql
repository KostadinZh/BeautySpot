-- Apply after hardening.sql. Existing rows start at version 0.
begin;
alter table public.customer_data add column if not exists version bigint not null default 0;
revoke insert, update, delete on public.customer_data from anon, authenticated;
drop policy if exists "Users insert own customer data" on public.customer_data;
drop policy if exists "Users update own customer data" on public.customer_data;

-- A single conditional write prevents stale devices from overwriting newer data.
create or replace function public.save_customer_data(
  p_user_id uuid, p_expected_version bigint, p_bookings jsonb, p_favorites text[]
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  next_version bigint;
  booking jsonb;
begin
  if auth.uid() is null or auth.uid() is distinct from p_user_id then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_bookings is null or jsonb_typeof(p_bookings) <> 'array'
    or p_favorites is null or p_expected_version is null or p_expected_version < -1 then
    raise exception 'Invalid data' using errcode = '22023';
  end if;
  if jsonb_array_length(p_bookings) > 100 or octet_length(p_bookings::text) > 65536
    or cardinality(p_favorites) > 100 or octet_length(p_favorites::text) > 12000
    or exists(select 1 from unnest(p_favorites) f where f is null or char_length(f) not between 1 and 100) then
    raise exception 'Data limit exceeded' using errcode = '22023';
  end if;
  for booking in select value from jsonb_array_elements(p_bookings) loop
    if jsonb_typeof(booking) <> 'object'
      or jsonb_typeof(booking->'id') is distinct from 'string'
      or jsonb_typeof(booking->'salonId') is distinct from 'string'
      or jsonb_typeof(booking->'salon') is distinct from 'string'
      or jsonb_typeof(booking->'service') is distinct from 'string'
      or jsonb_typeof(booking->'date') is distinct from 'string'
      or jsonb_typeof(booking->'time') is distinct from 'string'
      or jsonb_typeof(booking->'createdAt') is distinct from 'string'
      or jsonb_typeof(booking->'price') is distinct from 'number'
      or jsonb_typeof(booking->'duration') is distinct from 'number'
      or char_length(booking->>'id') not between 1 and 100
      or char_length(booking->>'salonId') not between 1 and 100
      or char_length(booking->>'salon') not between 1 and 70
      or char_length(booking->>'service') not between 1 and 70
      or (booking->>'date') !~ '^\d{4}-\d{2}-\d{2}$'
      or (booking->>'time') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      or char_length(booking->>'createdAt') > 40
      or (booking - array['id','salonId','salon','service','date','time','createdAt','price','duration']) <> '{}'::jsonb then
      raise exception 'Invalid booking' using errcode = '22023';
    end if;
    perform (booking->>'date')::date, (booking->>'createdAt')::timestamptz;
    if (booking->>'price')::numeric not between 0 and 999999
      or (booking->>'duration')::numeric not between 5 and 600 then
      raise exception 'Invalid booking values' using errcode = '22023';
    end if;
  end loop;
  if p_expected_version = -1 then
    insert into public.customer_data(user_id, bookings, favorites, version)
    values(p_user_id, p_bookings, p_favorites, 0)
    on conflict (user_id) do nothing returning version into next_version;
  else
    update public.customer_data
    set bookings = p_bookings, favorites = p_favorites,
        version = version + 1, updated_at = now()
    where user_id = p_user_id and version = p_expected_version
    returning version into next_version;
  end if;
  if next_version is null then
    raise exception 'Data changed on another device' using errcode = '40001';
  end if;
  return next_version;
end;
$$;
revoke all on function public.save_customer_data(uuid, bigint, jsonb, text[]) from public, anon;
grant execute on function public.save_customer_data(uuid, bigint, jsonb, text[]) to authenticated;
commit;
