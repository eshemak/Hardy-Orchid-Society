-- Run once in the Supabase SQL editor before deploying the password-management UI.
begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
do $$
begin
  if to_regprocedure('extensions.crypt(text,text)') is null then
    raise exception 'The pgcrypto extension must be installed in the extensions schema.';
  end if;
end;
$$;
create table if not exists public.identification_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.identification_admins
  add column if not exists must_change_password boolean not null default true,
  add column if not exists initial_password_hash text;
revoke all on public.identification_admins from public, anon, authenticated;
alter table public.identification_admins enable row level security;

update public.identification_admins a
set initial_password_hash = u.encrypted_password
from auth.users u
where a.user_id = u.id and a.must_change_password and a.initial_password_hash is null;

do $$
begin
  if exists (
    select 1 from public.identification_admins
    where must_change_password and (initial_password_hash is null or initial_password_hash not like '$2a$%')
  ) then
    raise exception 'Each administrator needs a bcrypt password before enabling first-login password changes.';
  end if;
end;
$$;

create or replace function public.capture_identification_admin_password()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
begin
  select encrypted_password into new.initial_password_hash from auth.users where id = new.user_id;
  if new.initial_password_hash is null or new.initial_password_hash not like '$2a$%' then
    raise exception 'Create the administrator with a bcrypt password before adding them to the allowlist.';
  end if;
  new.must_change_password := true;
  return new;
end;
$$;
drop trigger if exists capture_identification_admin_password on public.identification_admins;
create trigger capture_identification_admin_password before insert on public.identification_admins
  for each row execute function public.capture_identification_admin_password();

create or replace function public.identification_admin_status()
returns text language sql stable security definer
set search_path = pg_catalog, public
as $$
  select coalesce((
    select case when must_change_password then 'password_change_required' else 'active' end
    from public.identification_admins where user_id = auth.uid()
  ), 'not_admin');
$$;

create or replace function public.finish_identification_password_change(new_password text)
returns boolean language plpgsql security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  old_hash text;
  current_hash text;
begin
  select a.initial_password_hash, u.encrypted_password into old_hash, current_hash
  from public.identification_admins a join auth.users u on u.id = a.user_id
  where a.user_id = auth.uid() and a.must_change_password
  for update of a, u;

  if old_hash is null or current_hash is null or current_hash not like '$2a$%'
     or new_password is null or octet_length(new_password) > 72
     or char_length(new_password) < 12 or new_password !~ '[A-Z]'
     or new_password !~ '[a-z]' or new_password !~ '[0-9]'
     or new_password !~ '[[:punct:]]' then
    return false;
  end if;
  if extensions.crypt(new_password, current_hash) <> current_hash
     or extensions.crypt(new_password, old_hash) = old_hash then
    return false;
  end if;

  update public.identification_admins
  set must_change_password = false, initial_password_hash = null
  where user_id = auth.uid();
  return true;
end;
$$;

create or replace function public.is_identification_admin()
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.identification_admins
    where user_id = auth.uid() and not must_change_password
  );
$$;
revoke all on function public.capture_identification_admin_password() from public, anon, authenticated;
revoke all on function public.identification_admin_status() from public, anon;
revoke all on function public.finish_identification_password_change(text) from public, anon;
revoke all on function public.is_identification_admin() from public, anon;
grant execute on function public.identification_admin_status() to authenticated;
grant execute on function public.finish_identification_password_change(text) to authenticated;
grant execute on function public.is_identification_admin() to authenticated;

commit;
