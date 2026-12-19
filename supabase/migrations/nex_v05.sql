-- NEX 0.5: atomic profile creation for new accounts, optional MFA enforcement.
begin;
create schema if not exists nex_private;
revoke all on schema nex_private from public, anon, authenticated;
grant usage on schema nex_private to authenticated;

create or replace function nex_private.create_signup_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  name_value text := pg_catalog.btrim(new.raw_user_meta_data->>'nex_display_name');
  username_value text := pg_catalog.lower(pg_catalog.btrim(new.raw_user_meta_data->>'nex_username'));
begin
  -- Legacy accounts and other providers finish their profile after signing in.
  if name_value is null and username_value is null then return new; end if;
  if name_value is null or username_value is null then
    raise exception 'NEX profile details are required';
  end if;
  -- DB constraints enforce unique, valid usernames. Never trust supplied role metadata.
  insert into public.nex_profiles (id, username, display_name)
  values (new.id, username_value, name_value);
  return new;
end;
$$;
revoke all on function nex_private.create_signup_profile() from public, anon, authenticated;
drop trigger if exists nex_create_signup_profile on auth.users;
create trigger nex_create_signup_profile after insert on auth.users
for each row execute function nex_private.create_signup_profile();

create or replace function nex_private.mfa_satisfied()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and
    (
      (auth.jwt()->>'aal') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors
        where user_id = auth.uid() and status = 'verified'
      )
    );
$$;
revoke all on function nex_private.mfa_satisfied() from public, anon, authenticated;
grant execute on function nex_private.mfa_satisfied() to authenticated;

create policy nex_require_profile_mfa on public.nex_profiles
as restrictive for all to authenticated
using ((select nex_private.mfa_satisfied()))
with check ((select nex_private.mfa_satisfied()));
create policy nex_require_message_mfa on public.nex_messages
as restrictive for all to authenticated
using ((select nex_private.mfa_satisfied()))
with check ((select nex_private.mfa_satisfied()));

-- A registered but unfinished profile cannot search other users.
create or replace function nex_private.has_profile()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.nex_profiles where id = auth.uid());
$$;
revoke all on function nex_private.has_profile() from public, anon, authenticated;
grant execute on function nex_private.has_profile() to authenticated;
create policy nex_directory_requires_profile on public.nex_profiles
as restrictive for select to authenticated
using (id = (select auth.uid()) or (select nex_private.has_profile()));
commit;
