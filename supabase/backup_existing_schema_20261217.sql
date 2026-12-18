-- ============================================================================
-- BACKUP / RECORD of the pre-existing Supabase schema in project
-- "dgtechworld-db" (org: digitaldenaustin's Org, Free plan, us-east-2),
-- inspected read-only on 2026-12-17 after the owner approved restoring it.
--
-- IMPORTANT: this is a DDL RECONSTRUCTION from dashboard/SQL inspection
-- (information_schema + pg_policies), NOT a pg_dump. Column types, nullability,
-- defaults, FKs, the updated_at trigger, RLS enablement, policy existence and
-- the storage bucket were verified; exact original policy expressions and
-- constraint names were NOT captured (definitions unknown, possibly
-- profiles-role based). All five tables contained 0 rows at inspection, auth
-- had 0 users, and there were no backups/migrations in the project, so no
-- business data existed to export.
--
-- LIVE-SCHEMA VARIANCE discovered 2026-12-17 on first migration apply:
-- the live schema differs from this reconstruction. The apply failed with
-- 'column "compare_at_price" of relation "public.products" does not exist'
-- at a COMMENT statement and rolled back (nothing was applied), and notices
-- showed products.storage, color, summary, testing_notes and battery_health
-- ALREADY EXIST live (they are not in the products reconstruction below).
-- Treat this file as an approximate record only. The migration
-- (202612170001_init.sql) is now defensive: it creates the five base tables
-- if missing and adds every assumed-existing column IF NOT EXISTS before
-- referencing it, so it tolerates this variance in either direction.
--
-- This file lives OUTSIDE supabase/migrations/ on purpose: it is a historical
-- record, not something to apply. The adapted, non-destructive migration is
-- supabase/migrations/202612170001_init.sql.
-- ============================================================================

-- Extensions: pgcrypto assumed (gen_random_uuid() defaults present).

create table public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null,
  title            text not null,
  brand            text,
  model            text,
  category         text not null,
  condition        text not null,
  price            integer not null,          -- money: integer (cents adopted)
  compare_at_price integer,                   -- money: integer (cents adopted)
  description      text,
  specs            jsonb not null default '{}'::jsonb,
  stock            integer not null default 1,
  status           text not null default 'available',
  featured         boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
-- Trigger verified: products_set_updated_at (maintains updated_at).
-- RLS enabled. Policies verified to exist (exact expressions unknown):
--   * public SELECT
--   * authenticated "Admins can manage ..." ALL

create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url        text not null,
  alt        text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
-- RLS enabled. Policies: public SELECT + authenticated "Admins ..." ALL.

create table public.sell_submissions (
  id             uuid primary key default gen_random_uuid(),
  customer_name  text not null,
  customer_email text not null,
  customer_phone text,
  device_type    text not null,
  brand          text,
  model          text not null,
  storage        text,
  condition      text not null,
  asking_price   integer,                     -- money: integer (cents adopted)
  details        text,
  photo_urls     text[] not null default '{}',
  status         text not null default 'new',
  created_at     timestamptz not null default now()
);
-- RLS enabled. Policies: anyone INSERT + admin ALL.

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text not null default 'customer',
  created_at timestamptz not null default now()
);
-- RLS enabled. Policies: own-row INSERT / SELECT.

create table public.pickup_requests (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid references public.products(id) on delete set null,
  customer_name  text not null,
  customer_email text not null,
  customer_phone text,
  preferred_time text,
  message        text,
  status         text not null default 'new',
  created_at     timestamptz not null default now()
);
-- RLS enabled. Policies: anyone INSERT + admin ALL.

-- Auth (verified): 0 users; Email provider enabled; public signups allowed
-- with email confirmation; anonymous sign-ins off; all social providers off.
-- (Owner decision 2026-12-17: disable public registration in the dashboard;
-- admin access via admin_allowlist only.)

-- Storage (verified): bucket "product-images", PUBLIC, 0 policies at first
-- inspection; a later inspection found 4 policies (public SELECT,
-- authenticated INSERT/UPDATE/DELETE named "Admins ..."). No file-size limit
-- set (global 50 MB), any MIME type allowed.

-- End of reconstructed pre-existing schema (2026-12-17, all tables empty).
