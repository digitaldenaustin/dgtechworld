-- ============================================================================
-- PRE-REBUILD RECORD (verified 2026-12-17, before migration 003 clean rebuild)
-- Project dgtechworld-db, ref bxjrsaeklxcxgetyyfdc, org digitaldenaustin's Org
-- (Free, us-east-2). Applied migrations: ONLY 202612170001 'init' (88 stmts);
-- 002 failed/rolled back, never recorded; 002 is now a documented no-op and
-- 003_clean_rebuild replaces the schema below (owner-approved, tables empty).
-- Tables: ad_spend, admin_allowlist, customers, expenses, listings,
-- pickup_requests, product_images, products, profiles, purchases, sales,
-- sell_submissions; view public_products. Buckets product-images +
-- sell-submissions private, storage policies secure.
-- products (49 cols, verbatim): id, slug, title, brand, model, category,
-- condition, description, price int, compare_at_price int, specs jsonb,
-- stock int, status, featured, created_at, updated_at, storage, color,
-- summary, testing_notes, battery_health, sku, serial_number, imei,
-- cost int, quantity int, is_published, published_at, archived_at, source,
-- supplier, purchase_id, condition_grade, carrier, unlocked, defects,
-- included text, tags text, search_vector, image_url, name,
-- original_price int, store_id, store_location, location, warranty text,
-- shipping_available, pickup_available, is_test.
-- Dangerous policies live pre-rebuild: products_public_select (anon SELECT
-- base products incl. cost/imei/serial/supplier where status='available'),
-- product_images_public_select (qual=true), sell/pickup insert with_check=true.
-- All application tables believed 0 rows; migration 003 aborts if any row
-- exists. Historical reconstruction follows below (approximate, superseded).
-- ============================================================================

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

-- ============================================================================
-- ACTUAL LIVE SCHEMA (complete retrieval AFTER 202612170001 reportedly
-- applied, 2026-12-17). This supersedes the reconstruction above, which was
-- materially wrong. Column lists as retrieved; types only where verified.
--
-- products: id, slug (unique), title, brand, model, category, condition,
--   price int NULLABLE, compare_at_price, description, specs, stock, status,
--   featured, created_at, updated_at, storage, color, summary, testing_notes,
--   battery_health, sku, serial_number, imei, cost_cents, price_cents,
--   compare_at_price_cents, quantity, location, warranty_days,
--   shipping_available, local_pickup_available, published_at, archived_at,
--   source, supplier, purchase_id FK, condition_grade, carrier, unlocked,
--   defects, included_accessories, tags, search_vector, image_url, name,
--   original_price_cents, store_id, store_location.
--   ABSENT (despite 001): is_published, is_test, short_title, highlights,
--   included, notes, carrier_lock, purchase_cost_cents, serial_imei_private,
--   private_notes, listing_date, sold_date.
-- product_images: id, product_id FK CASCADE, image_url, alt_text, sort_order,
--   created_at, url default '', alt, is_primary.
-- customers: id, name, email, phone, address, notes, created_at, updated_at,
--   source, tags, auth_user_id UNIQUE.
-- sales: id, product_id, customer_id, channel, sale_price_cents, cost_cents,
--   fees_cents, shipping_cents, tax_cents, sold_at, notes, created_at,
--   updated_at, quantity, payment_method, order_reference.
--   (NO net_profit_cents, platform, sale_date, packaging/other columns.)
-- purchases: id, supplier, seller_name, total_cost_cents, purchased_at,
--   notes, created_at, updated_at, sell_submission_id FK.
-- expenses: id, category, description, amount_cents, expense_date, notes,
--   created_at, updated_at. (No product_id/vendor.)
-- listings: id, product_id, channel, external_id, url, status, created_at,
--   updated_at. (No platform/list_price/listed_date/unique.)
-- ad_spend: id, platform, campaign, amount_cents, spend_date, listing_id,
--   product_id, notes, created_at, updated_at, channel, impressions, clicks.
-- sell_submissions: customer_name/email/phone, device_type, brand, model,
--   storage, condition, asking_price, details, photo_urls, status, carrier,
--   defects, included_accessories (NOT included).
-- profiles: id, email, full_name, created_at, is_admin bool, role.
-- pickup_requests: as reconstructed above (not re-verified column-by-column).
-- public_products VIEW (pre-002): id, slug, title, name, brand, model,
--   category, condition, condition_grade, storage, color, carrier, unlocked,
--   summary, description, testing_notes, battery_health, defects,
--   included_accessories, price_cents, compare_at_price_cents, quantity,
--   status, featured, specs, tags, image_url, shipping_available,
--   local_pickup_available, warranty_days, published_at, created_at,
--   updated_at. (No is_published/is_test filter columns.)
-- Constraints: PKs, slug unique, FKs only. NO status/money CHECKs.
-- RLS on all tables. DANGEROUS policies present pre-002:
--   products_public_select (anon/auth SELECT, qual status='available' AND
--     archived_at IS NULL — exposes cost_cents/imei/serial_number/supplier),
--   product_images_public_select (qual=true),
--   sell/pickup public INSERT with_check=true.
--   Other tables: admin_all via is_admin(). Storage: both buckets private,
--   policies secure (is_published_image).
-- Reconciliation: supabase/migrations/202612170002_reconcile_live_schema.sql
-- ============================================================================
