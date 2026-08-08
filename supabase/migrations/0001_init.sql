-- ============================================================
-- Recovery AI - Final Production Database Migration
-- Run this ONE file once in Supabase SQL Editor.
-- Safe to re-run: uses IF NOT EXISTS / DROP IF EXISTS guards
-- and never destroys existing user data.
-- ============================================================

-- Extensions -------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Enums -------------------------------------------------------
do $$ begin
  create type chat_mode as enum (
    'chat',
    'recovery_guide',
    'appeal',
    'additional_info',
    'email_reply',
    'customer_message',
    'follow_up'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type user_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;

-- Profiles ----------------------------------------------------
-- 1:1 with auth.users. Row Level Security enabled.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role user_role not null default 'user',
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Chats -------------------------------------------------------
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  mode chat_mode not null default 'chat',
  platform text,
  status text not null default 'active',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.chats enable row level security;

drop policy if exists "Users can view their own chats" on public.chats;
create policy "Users can view their own chats"
  on public.chats for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own chats" on public.chats;
create policy "Users can insert their own chats"
  on public.chats for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own chats" on public.chats;
create policy "Users can update their own chats"
  on public.chats for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own chats" on public.chats;
create policy "Users can delete their own chats"
  on public.chats for delete
  using (auth.uid() = user_id);

create index if not exists chats_user_id_idx on public.chats (user_id);
create index if not exists chats_created_at_idx on public.chats (created_at desc);

-- Messages ----------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  mode chat_mode,
  platform text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

drop policy if exists "Users can view their own messages" on public.messages;
create policy "Users can view their own messages"
  on public.messages for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own messages" on public.messages;
create policy "Users can insert their own messages"
  on public.messages for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own messages" on public.messages;
create policy "Users can update their own messages"
  on public.messages for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own messages" on public.messages;
create policy "Users can delete their own messages"
  on public.messages for delete
  using (auth.uid() = user_id);

create index if not exists messages_chat_id_idx on public.messages (chat_id, created_at asc);

-- Uploads -----------------------------------------------------
create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete set null,
  file_name text not null,
  file_type text not null,
  file_size bigint not null,
  storage_path text not null,
  storage_bucket text not null default 'uploads',
  public_url text,
  extracted_text text,
  extracted_data jsonb not null default '{}'::jsonb,
  ocr_engine text,
  ocr_status text not null default 'pending',
  ocr_error text,
  created_at timestamptz not null default now()
);

alter table public.uploads enable row level security;

drop policy if exists "Users can view their own uploads" on public.uploads;
create policy "Users can view their own uploads"
  on public.uploads for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own uploads" on public.uploads;
create policy "Users can insert their own uploads"
  on public.uploads for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own uploads" on public.uploads;
create policy "Users can update their own uploads"
  on public.uploads for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own uploads" on public.uploads;
create policy "Users can delete their own uploads"
  on public.uploads for delete
  using (auth.uid() = user_id);

create index if not exists uploads_user_id_idx on public.uploads (user_id);
create index if not exists uploads_chat_id_idx on public.uploads (chat_id);

-- Generated outputs ------------------------------------------
-- All generated documents are user-scoped and RLS protected.

-- Appeals
create table if not exists public.generated_appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete cascade,
  platform text not null,
  case_id text,
  reference_number text,
  title text,
  body text not null,
  language text not null default 'en',
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

alter table public.generated_appeals enable row level security;

drop policy if exists "Users can view their own appeals" on public.generated_appeals;
create policy "Users can view their own appeals"
  on public.generated_appeals for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own appeals" on public.generated_appeals;
create policy "Users can insert their own appeals"
  on public.generated_appeals for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own appeals" on public.generated_appeals;
create policy "Users can update their own appeals"
  on public.generated_appeals for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own appeals" on public.generated_appeals;
create policy "Users can delete their own appeals"
  on public.generated_appeals for delete
  using (auth.uid() = user_id);

create index if not exists generated_appeals_user_created_idx
  on public.generated_appeals (user_id, created_at desc);

-- Additional Information submissions
create table if not exists public.generated_additional_info (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete cascade,
  platform text not null,
  case_id text,
  reference_number text,
  body text not null,
  language text not null default 'en',
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

alter table public.generated_additional_info enable row level security;

drop policy if exists "Users can view their own additional info" on public.generated_additional_info;
create policy "Users can view their own additional info"
  on public.generated_additional_info for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own additional info" on public.generated_additional_info;
create policy "Users can insert their own additional info"
  on public.generated_additional_info for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own additional info" on public.generated_additional_info;
create policy "Users can update their own additional info"
  on public.generated_additional_info for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own additional info" on public.generated_additional_info;
create policy "Users can delete their own additional info"
  on public.generated_additional_info for delete
  using (auth.uid() = user_id);

create index if not exists generated_additional_info_user_created_idx
  on public.generated_additional_info (user_id, created_at desc);

-- Email replies
create table if not exists public.generated_email_replies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete cascade,
  platform text,
  original_email_id text,
  subject text,
  body text not null,
  language text not null default 'en',
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

alter table public.generated_email_replies enable row level security;

drop policy if exists "Users can view their own email replies" on public.generated_email_replies;
create policy "Users can view their own email replies"
  on public.generated_email_replies for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own email replies" on public.generated_email_replies;
create policy "Users can insert their own email replies"
  on public.generated_email_replies for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own email replies" on public.generated_email_replies;
create policy "Users can update their own email replies"
  on public.generated_email_replies for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own email replies" on public.generated_email_replies;
create policy "Users can delete their own email replies"
  on public.generated_email_replies for delete
  using (auth.uid() = user_id);

create index if not exists generated_email_replies_user_created_idx
  on public.generated_email_replies (user_id, created_at desc);

-- Customer replies / updates (for recovery specialists)
create table if not exists public.generated_customer_replies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete cascade,
  client_name text,
  body text not null,
  language text not null default 'en',
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

alter table public.generated_customer_replies enable row level security;

drop policy if exists "Users can view their own customer replies" on public.generated_customer_replies;
create policy "Users can view their own customer replies"
  on public.generated_customer_replies for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own customer replies" on public.generated_customer_replies;
create policy "Users can insert their own customer replies"
  on public.generated_customer_replies for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own customer replies" on public.generated_customer_replies;
create policy "Users can update their own customer replies"
  on public.generated_customer_replies for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own customer replies" on public.generated_customer_replies;
create policy "Users can delete their own customer replies"
  on public.generated_customer_replies for delete
  using (auth.uid() = user_id);

create index if not exists generated_customer_replies_user_created_idx
  on public.generated_customer_replies (user_id, created_at desc);

-- Triggers -----------------------------------------------------

-- Create a profile row whenever a new auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep updated_at fresh.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_chats_updated_at on public.chats;
create trigger set_chats_updated_at
  before update on public.chats
  for each row execute procedure public.set_updated_at();

-- Storage buckets ---------------------------------------------
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do nothing;

-- Secure storage policies: only authenticated users may manage
-- objects in the uploads bucket. No anonymous access.
drop policy if exists "Users can view uploads" on storage.objects;
create policy "Users can view uploads"
  on storage.objects for select
  using (bucket_id = 'uploads' and auth.role() = 'authenticated');

drop policy if exists "Users can upload files" on storage.objects;
create policy "Users can upload files"
  on storage.objects for insert
  with check (
    bucket_id = 'uploads'
    and auth.role() = 'authenticated'
  );

drop policy if exists "Users can update uploads" on storage.objects;
create policy "Users can update uploads"
  on storage.objects for update
  using (bucket_id = 'uploads' and auth.role() = 'authenticated');

drop policy if exists "Users can delete uploads" on storage.objects;
create policy "Users can delete uploads"
  on storage.objects for delete
  using (bucket_id = 'uploads' and auth.role() = 'authenticated');
