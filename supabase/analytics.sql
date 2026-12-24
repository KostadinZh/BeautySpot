-- Optional first-party aggregate analytics. Apply after the core migrations.
begin;
create schema if not exists beautyspot_private;
revoke all on schema beautyspot_private from public, anon, authenticated;
create table if not exists beautyspot_private.analytics_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null, count integer not null check (count between 1 and 60),
  primary key(user_id, day)
);
create table if not exists beautyspot_private.analytics_daily (
  day date not null, event text not null check (event in ('sign_up','demo_booking')),
  count bigint not null check (count > 0), primary key(day, event)
);
create index if not exists analytics_limits_day_idx on beautyspot_private.analytics_limits(day);
alter table beautyspot_private.analytics_limits enable row level security;
alter table beautyspot_private.analytics_daily enable row level security;
revoke all on beautyspot_private.analytics_limits, beautyspot_private.analytics_daily from public, anon, authenticated;
create or replace function public.record_beautyspot_event(p_user_id uuid, p_event text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'UTC')::date; accepted integer;
begin
  if uid is null or uid is distinct from p_user_id or p_event is null or p_event not in ('sign_up','demo_booking') then
    raise exception 'Invalid event' using errcode = '22023';
  end if;
  insert into beautyspot_private.analytics_limits(user_id, day, count) values(uid, today, 1)
  on conflict(user_id, day) do update set count = beautyspot_private.analytics_limits.count + 1
    where beautyspot_private.analytics_limits.count < 60
  returning count into accepted;
  if accepted is null then raise exception 'Event limit exceeded' using errcode = '42901'; end if;
  insert into beautyspot_private.analytics_daily(day, event, count) values(today, p_event, 1)
  on conflict(day, event) do update set count = beautyspot_private.analytics_daily.count + 1;
  delete from beautyspot_private.analytics_limits where day < today - 7;
  delete from beautyspot_private.analytics_daily where day < today - 90;
end;
$$;
revoke all on function public.record_beautyspot_event(uuid, text) from public, anon;
grant execute on function public.record_beautyspot_event(uuid, text) to authenticated;
commit;
