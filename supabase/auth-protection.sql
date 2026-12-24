-- Optional Supabase Password Verification Hook. Apply in staging first.
-- Enable public.beautyspot_password_check in Authentication > Hooks afterwards.
-- Valid passwords remain usable during cooldown to avoid attacker-induced lockout.
begin;
create schema if not exists beautyspot_private;
revoke all on schema beautyspot_private from public, anon, authenticated;
create table if not exists beautyspot_private.password_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  failures integer not null default 0,
  window_started timestamptz not null default now(),
  blocked_until timestamptz
);
alter table beautyspot_private.password_attempts enable row level security;
revoke all on beautyspot_private.password_attempts from public, anon, authenticated;

create or replace function public.beautyspot_password_check(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (event->>'user_id')::uuid;
  valid_password boolean := (event->>'valid')::boolean;
  attempt beautyspot_private.password_attempts%rowtype;
  t timestamptz := clock_timestamp();
begin
  if uid is null or valid_password is null then
    return jsonb_build_object('decision','continue');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if valid_password then
    delete from beautyspot_private.password_attempts where user_id = uid;
    return jsonb_build_object('decision','continue');
  end if;
  select * into attempt from beautyspot_private.password_attempts where user_id = uid;
  if found and attempt.blocked_until > t then
    return jsonb_build_object('decision','reject','message','Too many attempts. Try again in one minute.','should_logout_user',false);
  end if;
  if not found or attempt.window_started <= t - interval '1 minute' then
    insert into beautyspot_private.password_attempts(user_id,failures,window_started,blocked_until)
      values(uid,1,t,null) on conflict(user_id) do update
      set failures=1, window_started=t, blocked_until=null;
  elsif attempt.blocked_until is null or attempt.blocked_until <= t then
    update beautyspot_private.password_attempts set failures=failures+1,
      blocked_until=case when failures+1 >= 5 then t + interval '1 minute' else null end
      where user_id=uid;
    if attempt.failures+1 >= 5 then
      return jsonb_build_object('decision','reject','message','Too many attempts. Try again in one minute.','should_logout_user',false);
    end if;
  else
    return jsonb_build_object('decision','reject','message','Too many attempts. Try again in one minute.','should_logout_user',false);
  end if;
  return jsonb_build_object('decision','continue');
end;
$$;
revoke all on function public.beautyspot_password_check(jsonb) from public, anon, authenticated;
grant execute on function public.beautyspot_password_check(jsonb) to supabase_auth_admin;
commit;
