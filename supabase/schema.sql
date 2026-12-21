-- ============================================================================
-- SAFA: RUANG HARIAN MUSLIMAH - SUPABASE DATABASE SCHEMA & RLS POLICIES
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New Query
-- Skrip bersifat idempoten (aman dijalankan ulang).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. FUNGSI PEMBANTU TIMESTAMP (updated_at otomatis)
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. TABEL PROFIL & PREFERENSI PENGGUNA (public.profiles)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Sahabat',
  city_id text not null default 'jakarta',
  city_name text not null default 'Jakarta',
  lat double precision not null default -6.2088,
  lng double precision not null default 106.8456,
  salary_day smallint not null default 25 check (salary_day between 1 and 28),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  low_energy_mode boolean not null default false,
  hide_balances boolean not null default false,
  arabic_font_scale text not null default 'md' check (arabic_font_scale in ('sm', 'md', 'lg')),
  dev_unlock_all boolean not null default true,
  pinned_module_ids text[] not null default array['rencana', 'keuangan'],
  pin_enabled boolean not null default false,
  pin_hash text null,
  pin_updated_at bigint null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Migrasi aman bagi proyek Supabase yang sudah menjalankan skrip sebelumnya:
alter table public.profiles add column if not exists pin_enabled boolean not null default false;
alter table public.profiles add column if not exists pin_hash text null;
alter table public.profiles add column if not exists pin_updated_at bigint null;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 3. TABEL HAK AKSES MODUL / PEMBELIAN FITUR (public.user_module_entitlements)
-- ----------------------------------------------------------------------------
create table if not exists public.user_module_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  module_id text not null check (
    module_id in (
      'rencana',
      'ibadah',
      'keuangan',
      'dapur',
      'usaha',
      'tantangan',
      'jurnal',
      'kajian_eo',
      'lingkar',
      'parenting',
      'umrah_haji'
    )
  ),
  unlocked boolean not null default false,
  enabled boolean not null default true,
  source text not null default 'free_core' check (
    source in ('free_core', 'dev_unlock', 'purchase', 'bundle', 'voucher')
  ),
  purchased_at timestamptz null,
  order_ref text null,
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, module_id)
);

create index if not exists idx_user_module_entitlements_user
  on public.user_module_entitlements (user_id, order_index);

drop trigger if exists trg_entitlements_updated_at on public.user_module_entitlements;
create trigger trg_entitlements_updated_at
  before update on public.user_module_entitlements
  for each row execute function public.set_updated_at();

alter table public.user_module_entitlements enable row level security;

drop policy if exists "entitlements_select_own" on public.user_module_entitlements;
create policy "entitlements_select_own"
  on public.user_module_entitlements for select
  using (auth.uid() = user_id);

-- Catatan produksi: saat payment webhook (Midtrans/Xendit) sudah aktif,
-- batasi INSERT/UPDATE kolom `unlocked` hanya melalui service_role / Edge Function.
drop policy if exists "entitlements_insert_own" on public.user_module_entitlements;
create policy "entitlements_insert_own"
  on public.user_module_entitlements for insert
  with check (auth.uid() = user_id);

drop policy if exists "entitlements_update_own" on public.user_module_entitlements;
create policy "entitlements_update_own"
  on public.user_module_entitlements for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. TABEL SINKRONISASI OFFLINE-FIRST (public.user_sync_records)
-- Menyimpan seluruh catatan Dexie (Ibadah, Haid, Keuangan, Dapur, Usaha, Kajian)
-- dengan isolasi penuh per pengguna (Row Level Security).
-- ----------------------------------------------------------------------------
create table if not exists public.user_sync_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null check (
    entity_type in (
      'daily_routines',
      'routine_logs',
      'tasks',
      'haid_cycles',
      'focus_sessions',
      'wallets',
      'categories',
      'transactions',
      'wallet_transfers',
      'bill_reminders',
      'recurring_rules',
      'savings_goals',
      'debts',
      'zakat_records',
      'quick_templates',
      'pantry_items',
      'challenges',
      'challenge_logs',
      'qadha_fasts',
      'wellness_logs',
      'reading_items',
      'annual_goals',
      'dzikir_logs',
      'khatam_plans',
      'hafalan_items',
      'meal_plans',
      'shopping_items',
      'business_entries',
      'business_orders',
      'arisan_groups',
      'kajian_notes'
    )
  ),
  entity_id text not null,
  payload jsonb not null default '{}'::jsonb,
  client_updated_at bigint not null default 0,
  deleted_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entity_type, entity_id)
);

create index if not exists idx_user_sync_records_delta
  on public.user_sync_records (user_id, entity_type, updated_at desc);

drop trigger if exists trg_user_sync_records_updated_at on public.user_sync_records;
create trigger trg_user_sync_records_updated_at
  before update on public.user_sync_records
  for each row execute function public.set_updated_at();

alter table public.user_sync_records enable row level security;

drop policy if exists "sync_records_select_own" on public.user_sync_records;
create policy "sync_records_select_own"
  on public.user_sync_records for select
  using (auth.uid() = user_id);

drop policy if exists "sync_records_insert_own" on public.user_sync_records;
create policy "sync_records_insert_own"
  on public.user_sync_records for insert
  with check (auth.uid() = user_id);

drop policy if exists "sync_records_update_own" on public.user_sync_records;
create policy "sync_records_update_own"
  on public.user_sync_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "sync_records_delete_own" on public.user_sync_records;
create policy "sync_records_delete_own"
  on public.user_sync_records for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. TRIGGER OTOMATIS SAAT PENGGUNA BARU MENDAFTAR (auth.users -> profiles + modul inti)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Sahabat');

  insert into public.profiles (id, display_name)
  values (new.id, v_name)
  on conflict (id) do nothing;

  insert into public.user_module_entitlements (user_id, module_id, unlocked, enabled, source, order_index)
  values
    (new.id, 'rencana', true, true, 'free_core', 0),
    (new.id, 'ibadah', true, true, 'free_core', 1)
  on conflict (user_id, module_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
