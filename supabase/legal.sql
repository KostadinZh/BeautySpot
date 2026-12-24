-- Apply after hardening.sql. New signups must accept the displayed version.
-- Age eligibility is self-declared, not verified identity or parental consent.
begin;
create table if not exists public.terms_acceptances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  accepted_at timestamptz not null default now()
);
alter table public.terms_acceptances enable row level security;
revoke all on public.terms_acceptances from anon, authenticated;
grant select on public.terms_acceptances to authenticated;
drop policy if exists "Read own acceptance" on public.terms_acceptances;
create policy "Read own acceptance" on public.terms_acceptances for select to authenticated using (user_id = auth.uid());

create or replace function public.record_beautyspot_acceptance()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'terms_version' is distinct from '2026-12-24-v2'
    or new.raw_user_meta_data->>'privacy_version' is distinct from '2026-12-24-v2'
    or new.raw_user_meta_data->>'terms_accepted' is distinct from 'true'
    or new.raw_user_meta_data->>'age_eligible' is distinct from 'true' then
    raise exception 'Current terms and age eligibility are required';
  end if;
  insert into public.terms_acceptances(user_id, terms_version, privacy_version)
  values(new.id, '2026-12-24-v2', '2026-12-24-v2');
  return new;
end;
$$;
revoke all on function public.record_beautyspot_acceptance() from public, anon, authenticated;
drop trigger if exists record_beautyspot_acceptance on auth.users;
create trigger record_beautyspot_acceptance after insert on auth.users
for each row execute function public.record_beautyspot_acceptance();
commit;
