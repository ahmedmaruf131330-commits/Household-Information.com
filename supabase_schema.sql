-- Household Information Assistant — Supabase PostgreSQL Schema
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- Safe to run on a fresh project. Row Level Security (RLS) is enabled on all tables.

-- Enable pgcrypto for UUID generation if not already enabled
create extension if not exists pgcrypto;

-- 1. User Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Automatically create a profile row on sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Scan Records table (NO raw document images stored — text fields only for privacy)
create table if not exists public.scan_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  document_type text not null check (document_type in ('nid', 'birth')),
  name_bn text not null default '',
  name_en text not null default '',
  father_name_bn text not null default '',
  father_name_en text not null default '',
  mother_name_bn text not null default '',
  mother_name_en text not null default '',
  full_name text not null default '',
  father_name text not null default '',
  mother_name text not null default '',
  date_of_birth text not null default '',
  document_number text not null default '',
  raw_text text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe upgrade if the table was created earlier without bilingual columns
alter table public.scan_records add column if not exists name_bn text not null default '';
alter table public.scan_records add column if not exists name_en text not null default '';
alter table public.scan_records add column if not exists father_name_bn text not null default '';
alter table public.scan_records add column if not exists father_name_en text not null default '';
alter table public.scan_records add column if not exists mother_name_bn text not null default '';
alter table public.scan_records add column if not exists mother_name_en text not null default '';

create index if not exists idx_scan_records_user_created
  on public.scan_records (user_id, created_at desc);

alter table public.scan_records enable row level security;

-- Strictly isolate records so each user can ONLY access their own data
create policy "Users can select own scan records"
  on public.scan_records for select
  using (auth.uid() = user_id);

create policy "Users can insert own scan records"
  on public.scan_records for insert
  with check (auth.uid() = user_id);

create policy "Users can update own scan records"
  on public.scan_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own scan records"
  on public.scan_records for delete
  using (auth.uid() = user_id);

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_scan_records_updated_at on public.scan_records;
create trigger trg_scan_records_updated_at
  before update on public.scan_records
  for each row execute procedure public.set_updated_at();

-- 3. Privacy-safe aggregate Visitor Counter (daily counts, zero PII)
create table if not exists public.visitor_daily_counts (
  visit_date date primary key default current_date,
  visit_count bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.visitor_daily_counts enable row level security;

create policy "Anyone can read aggregate visitor counts"
  on public.visitor_daily_counts for select
  using (true);

-- Atomic RPC function to increment today's visit count and return totals
create or replace function public.record_visit()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today bigint;
  v_total bigint;
begin
  insert into public.visitor_daily_counts (visit_date, visit_count, updated_at)
  values (current_date, 1, now())
  on conflict (visit_date)
  do update set
    visit_count = public.visitor_daily_counts.visit_count + 1,
    updated_at = now()
  returning visit_count into v_today;

  select coalesce(sum(visit_count), 0) into v_total
  from public.visitor_daily_counts;

  return jsonb_build_object(
    'today_visitors', v_today,
    'total_visitors', v_total
  );
end;
$$;

grant execute on function public.record_visit() to anon, authenticated;
