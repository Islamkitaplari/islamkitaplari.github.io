-- İslam Kitapları: Supabase SQL kurulumu
-- Önce bu dosyayı Supabase Dashboard > SQL Editor bölümünde çalıştırın.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null default '',
  category text not null,
  description text not null default '',
  cover_url text,
  pdf_url text not null,
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_library_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_library_admin() from public;
grant execute on function public.is_library_admin() to anon, authenticated;

alter table public.books enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Public can read published books" on public.books;
create policy "Public can read published books" on public.books
for select to anon, authenticated using (published = true or public.is_library_admin());

drop policy if exists "Admins can insert books" on public.books;
create policy "Admins can insert books" on public.books
for insert to authenticated with check (public.is_library_admin());

drop policy if exists "Admins can update books" on public.books;
create policy "Admins can update books" on public.books
for update to authenticated using (public.is_library_admin()) with check (public.is_library_admin());

drop policy if exists "Admins can delete books" on public.books;
create policy "Admins can delete books" on public.books
for delete to authenticated using (public.is_library_admin());

drop policy if exists "Admins can read admin list" on public.admin_users;
create policy "Admins can read admin list" on public.admin_users
for select to authenticated using (public.is_library_admin());

-- Herkese açık okuma/indirme; yükleme, değiştirme ve silme yalnızca admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('book-files', 'book-files', true, 52428800, array['application/pdf']),
  ('book-covers', 'book-covers', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view book files" on storage.objects;
create policy "Public can view book files" on storage.objects
for select to anon, authenticated using (bucket_id in ('book-files','book-covers'));

drop policy if exists "Admins can upload book files" on storage.objects;
create policy "Admins can upload book files" on storage.objects
for insert to authenticated with check (bucket_id in ('book-files','book-covers') and public.is_library_admin());

drop policy if exists "Admins can update book files" on storage.objects;
create policy "Admins can update book files" on storage.objects
for update to authenticated using (bucket_id in ('book-files','book-covers') and public.is_library_admin())
with check (bucket_id in ('book-files','book-covers') and public.is_library_admin());

drop policy if exists "Admins can delete book files" on storage.objects;
create policy "Admins can delete book files" on storage.objects
for delete to authenticated using (bucket_id in ('book-files','book-covers') and public.is_library_admin());

-- ADMIN KULLANICISI EKLEME:
-- 1) Supabase Dashboard > Authentication > Users bölümünden kullanıcı oluşturun.
-- 2) Kullanıcının UUID'sini kopyalayın.
-- 3) Aşağıdaki satırı UUID ile doldurup çalıştırın:
-- insert into public.admin_users (user_id) values ('AUTH_USER_UUID_BURAYA');
