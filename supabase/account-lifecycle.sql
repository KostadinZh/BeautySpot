-- Apply after legal.sql. Real salon ownership and real bookings require a separate retention review.
begin;
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  issued bigint := coalesce((auth.jwt()->>'iat')::bigint, 0);
begin
  if uid is null or issued < extract(epoch from now())::bigint - 300 then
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
