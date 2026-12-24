-- Apply after legal.sql. Real salon ownership and real bookings require a separate retention review.
begin;
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  methods jsonb := auth.jwt()->'amr';
  recent_password boolean := false;
begin
  -- A refreshed token has a new iat without a new password sign-in.
  if jsonb_typeof(methods) = 'array' then
    select exists (
      select 1 from jsonb_array_elements(methods) m
      where m->>'method' = 'password'
        and case when m->>'timestamp' ~ '^[0-9]{1,12}$'
          then (m->>'timestamp')::numeric between extract(epoch from now()) - 300 and extract(epoch from now()) + 30
          else false end
    ) into recent_password;
  end if;
  if uid is null or not recent_password then
    raise exception 'Recent authentication required' using errcode = '42501';
  end if;
  if exists(select 1 from public.salons where owner_id = uid)
    or exists(select 1 from public.bookings where customer_id = uid) then
    raise exception 'Contact support to review existing business records' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
commit;
