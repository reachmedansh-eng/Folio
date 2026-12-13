-- Folio: complete database setup. Paste this whole file into Supabase > SQL Editor and press Run.
-- It is the two files in supabase/migrations joined in order, and is safe to run more than once.

-- Folio: identity foundation
-- One profile per authenticated user. Everything the Dashboard builds later
-- (folios, pieces, projects, achievements …) should reference public.profiles(id).

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'Public identity of a Folio user; 1:1 with auth.users.';

-- Row Level Security: a user can only see and change their own profile.
alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by their owner" on public.profiles;
create policy "Profiles are viewable by their owner"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Profiles are editable by their owner" on public.profiles;
create policy "Profiles are editable by their owner"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Keep updated_at honest.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Create the profile the moment an account is created (email/password or Google).
-- Email sign-up passes full_name in user metadata; Google provides full_name / name and avatar_url.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')), ''),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- Folio: the student's website document and their uploaded pictures.
-- Run after 20260928000000_profiles.sql. Safe to run more than once.
--
-- One row per user in public.folios holds the whole Folio document, in the same shape the
-- app uses (src/folio/site.ts → FolioDoc):
--   about    name, headline, intro, school, level, location
--   content  the seven category lists (achievements, projects, skills, leadership,
--            experiences, interests, extracurriculars), 0–5 entries each
--   extras   optional website sections (gallery, certifications, contact …)
--   site     template, colours, font, section order, hidden sections
--   draft    unsaved editor changes, or null

create table if not exists public.folios (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  about       jsonb not null default '{}'::jsonb,
  content     jsonb not null default '{}'::jsonb,
  extras      jsonb not null default '[]'::jsonb,
  site        jsonb not null default '{}'::jsonb,
  draft       jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.folios is 'One Folio document per user: about, seven category lists, optional sections and site settings.';

-- ---------------------------------------------------------------------------
-- Limits, enforced in the database as well as the app:
-- five entries per category, ten optional sections, eight items per section.
-- ---------------------------------------------------------------------------
create or replace function public.folio_within_limits(content jsonb, extras jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(coalesce(content, '{}'::jsonb)) = 'object'
    and jsonb_typeof(coalesce(extras, '[]'::jsonb)) = 'array'
    and not exists (
      select 1
      from unnest(array['achievements', 'projects', 'skills', 'leadership', 'experiences', 'interests', 'extracurriculars']) as k
      where jsonb_typeof(content -> k) is not null
        and (jsonb_typeof(content -> k) <> 'array' or jsonb_array_length(content -> k) > 5)
    )
    and jsonb_array_length(coalesce(extras, '[]'::jsonb)) <= 10
    and not exists (
      select 1
      from jsonb_array_elements(coalesce(extras, '[]'::jsonb)) as s
      where jsonb_typeof(s -> 'items') = 'array' and jsonb_array_length(s -> 'items') > 8
    );
$$;

alter table public.folios drop constraint if exists folios_within_limits;
alter table public.folios
  add constraint folios_within_limits
  check (public.folio_within_limits(content, extras));

alter table public.folios drop constraint if exists folios_draft_within_limits;
alter table public.folios
  add constraint folios_draft_within_limits
  check (draft is null or public.folio_within_limits(draft -> 'content', draft -> 'extras'));

-- ---------------------------------------------------------------------------
-- Row Level Security: a user can only read and change their own Folio.
-- (Public reading arrives with publishing, as a separate, explicit policy.)
-- ---------------------------------------------------------------------------
alter table public.folios enable row level security;

drop policy if exists "Folios are viewable by their owner" on public.folios;
create policy "Folios are viewable by their owner"
  on public.folios for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Folios are created by their owner" on public.folios;
create policy "Folios are created by their owner"
  on public.folios for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Folios are editable by their owner" on public.folios;
create policy "Folios are editable by their owner"
  on public.folios for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Folios are deletable by their owner" on public.folios;
create policy "Folios are deletable by their owner"
  on public.folios for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists folios_touch_updated_at on public.folios;
create trigger folios_touch_updated_at
  before update on public.folios
  for each row execute function public.touch_updated_at();

-- Every new profile gets an empty Folio, so the app can always update rather than insert.
create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.folios (user_id, about)
  values (new.id, jsonb_build_object('name', coalesce(new.full_name, '')))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_profile_created on public.profiles;
create trigger on_profile_created
  after insert on public.profiles
  for each row execute function public.handle_new_profile();

-- Accounts created before this migration.
insert into public.folios (user_id, about)
select p.id, jsonb_build_object('name', coalesce(p.full_name, ''))
from public.profiles p
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- Pictures: a private bucket, one folder per user (<user id>/<file>).
-- Images only, 5 MB each. Private until publishing exists.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('folio-media', 'folio-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Folio media is viewable by its owner" on storage.objects;
create policy "Folio media is viewable by its owner"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'folio-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Folio media is uploaded by its owner" on storage.objects;
create policy "Folio media is uploaded by its owner"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'folio-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Folio media is replaceable by its owner" on storage.objects;
create policy "Folio media is replaceable by its owner"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'folio-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'folio-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Folio media is deletable by its owner" on storage.objects;
create policy "Folio media is deletable by its owner"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'folio-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
