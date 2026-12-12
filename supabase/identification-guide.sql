-- Run in the Supabase SQL editor as the project owner.
create table if not exists public.identification_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on public.identification_admins from anon, authenticated;
alter table public.identification_admins enable row level security;

create or replace function public.is_identification_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.identification_admins where user_id = auth.uid()
  );
$$;
revoke all on function public.is_identification_admin() from public, anon;
grant execute on function public.is_identification_admin() to authenticated;

create table if not exists public.identification_pages (
  path text primary key check (
    path in ('Identification-guide.html', 'orchid-checklist.html')
    or path ~ '^orchids/[a-z0-9-]+[.]html$'
  ),
  content jsonb not null check (
    coalesce(jsonb_typeof(content) = 'object'
      and jsonb_typeof(content->'main') = 'string'
      and (path <> 'Identification-guide.html' or jsonb_typeof(content->'hero') = 'string'), false)
  ),
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.identification_pages enable row level security;
revoke all on public.identification_pages from anon, authenticated;
grant select on public.identification_pages to anon, authenticated;
grant insert, update on public.identification_pages to authenticated;

drop policy if exists "Identification pages are public" on public.identification_pages;
create policy "Identification pages are public" on public.identification_pages
  for select to anon, authenticated using (true);
drop policy if exists "Identification admins insert pages" on public.identification_pages;
create policy "Identification admins insert pages" on public.identification_pages
  for insert to authenticated with check (public.is_identification_admin());
drop policy if exists "Identification admins update pages" on public.identification_pages;
create policy "Identification admins update pages" on public.identification_pages
  for update to authenticated using (public.is_identification_admin())
  with check (public.is_identification_admin());

create or replace function public.touch_identification_page()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;
drop trigger if exists touch_identification_page on public.identification_pages;
create trigger touch_identification_page before insert or update on public.identification_pages
  for each row execute function public.touch_identification_page();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('identification-media', 'identification-media', true, 10485760,
        array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Identification admins upload media" on storage.objects;
create policy "Identification admins upload media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'identification-media' and public.is_identification_admin());
drop policy if exists "Identification admins see media" on storage.objects;
create policy "Identification admins see media" on storage.objects
  for select to authenticated
  using (bucket_id = 'identification-media' and public.is_identification_admin());
