-- ============================================================================
-- Digital Den OS — adapted migration for the EXISTING Supabase project
-- "dgtechworld-db" (Free plan, us-east-2). Owner-approved 2026-12-17.
--
-- HOW TO APPLY (no Supabase CLI link yet): open the Supabase dashboard for
-- dgtechworld-db -> SQL Editor -> paste this ENTIRE file -> Run. It is
-- non-destructive and repeatable/idempotent: existing tables and columns are
-- preserved (see supabase/backup_existing_schema_20261217.sql for the
-- pre-existing schema record; all tables were empty at inspection), new
-- columns/tables are added with IF NOT EXISTS, and policies are dropped and
-- recreated in their secure form. No rows are deleted or rewritten.
-- Later, once the CLI is linked: `supabase link --project-ref <ref>` and this
-- file can be tracked as applied (`supabase migration repair` if needed).
--
-- LIVE-SCHEMA VARIANCE (discovered 2026-12-17, first apply attempt):
-- the live dgtechworld-db schema differs from the earlier inspection --
-- products.compare_at_price did NOT exist (apply failed at its COMMENT and
-- rolled back, nothing was applied), while products.storage, color,
-- summary, testing_notes and battery_health already existed. This file is
-- therefore defensive: section 2a creates the five base tables if missing
-- and adds EVERY assumed-existing column IF NOT EXISTS before any COMMENT,
-- constraint, index, view or policy references it. Safe defaults are used
-- when adding NOT NULL columns to a possibly non-empty table.
--
-- CONVENTIONS (one authoritative field per attribute, no duplicates):
-- * ALL money is integer CENTS. Existing integer columns adopt this meaning:
--   products.price            = list price in cents (0 = "contact for price",
--                               since the column is NOT NULL)
--   products.compare_at_price = compare-at price in cents
--   sell_submissions.asking_price = asking price in cents
--   New money columns are named *_cents. The app UI works in dollars and
--   converts at the DB boundary (lib/store.ts dollarsToCents/centsToDollars).
-- * product_images.url is the single authoritative image reference (public
--   URL of the object in the product-images storage bucket).
-- * products.specs (jsonb) is the authoritative structured-spec field.
-- * Admin = email present in public.admin_allowlist (is_admin()). The
--   profiles.role column is kept for compatibility but grants nothing.
-- * Public storefront reads ONLY public.public_products (published +
--   available/pending, no private fields). Base tables deny anon entirely.
-- * Public registration is disabled in the dashboard (owner decision);
--   sell/pickup forms are insert-only for anon, with status/length checks.
-- NOTE (post-apply audit): live dgtechworld-db state did NOT match this file
-- (richer pre-existing schema, missing columns, dangerous public policies
-- survived). See 202612170002_reconcile_live_schema.sql, which reconciles
-- the actual live schema. Do not re-run/edit this applied migration.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1) Admin allowlist + is_admin()
-- ----------------------------------------------------------------------------
create table if not exists public.admin_allowlist (
  email      text primary key,
  created_at timestamptz not null default now()
);
comment on table public.admin_allowlist is
  'Emails allowed full admin access. Managed only via SQL editor / service role; no self-service path.';

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.admin_allowlist
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2a) Ensure base tables + every assumed-existing column BEFORE referencing
--     them anywhere below (comments/constraints/indexes/view/policies).
--     Live schema variance is real (see header): never assume a column from
--     inspection exists. Adding a column that already exists is a no-op
--     notice; existing columns, types and data are preserved untouched.
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid()
);
alter table public.products
  add column if not exists slug             text not null default '',
  add column if not exists title            text not null default '',
  add column if not exists brand            text,
  add column if not exists model            text,
  add column if not exists category         text not null default '',
  add column if not exists condition        text not null default '',
  add column if not exists price            integer not null default 0,
  add column if not exists compare_at_price integer,
  add column if not exists description      text,
  add column if not exists specs            jsonb not null default '{}'::jsonb,
  add column if not exists stock            integer not null default 1,
  add column if not exists status           text not null default 'available',
  add column if not exists featured         boolean not null default false,
  add column if not exists created_at       timestamptz not null default now(),
  add column if not exists updated_at       timestamptz not null default now();

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid()
);
alter table public.product_images
  add column if not exists product_id uuid references public.products(id) on delete cascade,
  add column if not exists url        text not null default '',
  add column if not exists alt        text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.sell_submissions (
  id uuid primary key default gen_random_uuid()
);
alter table public.sell_submissions
  add column if not exists customer_name  text not null default '',
  add column if not exists customer_email text not null default '',
  add column if not exists customer_phone text,
  add column if not exists device_type    text not null default '',
  add column if not exists brand          text,
  add column if not exists model          text not null default '',
  add column if not exists storage        text,
  add column if not exists condition      text not null default '',
  add column if not exists asking_price   integer,
  add column if not exists details        text,
  add column if not exists photo_urls     text[] not null default '{}',
  add column if not exists status         text not null default 'new',
  add column if not exists created_at     timestamptz not null default now();

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.profiles
  add column if not exists email      text,
  add column if not exists full_name  text,
  add column if not exists role       text not null default 'customer',
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.pickup_requests (
  id uuid primary key default gen_random_uuid()
);
alter table public.pickup_requests
  add column if not exists product_id     uuid references public.products(id) on delete set null,
  add column if not exists customer_name  text not null default '',
  add column if not exists customer_email text not null default '',
  add column if not exists customer_phone text,
  add column if not exists preferred_time text,
  add column if not exists message        text,
  add column if not exists status         text not null default 'new',
  add column if not exists created_at     timestamptz not null default now();

-- ----------------------------------------------------------------------------
-- 2b) Existing tables: add Digital Den OS columns (preserve everything).
--     Some of these already exist live (storage/color/summary/testing_notes/
--     battery_health) -- IF NOT EXISTS makes those no-ops.
-- ----------------------------------------------------------------------------
alter table public.products
  add column if not exists short_title          text,
  add column if not exists storage              text,
  add column if not exists color                text,
  add column if not exists is_published         boolean not null default false,
  add column if not exists summary              text not null default '',
  add column if not exists highlights           text[] not null default '{}',
  add column if not exists included             text[] not null default '{}',
  add column if not exists notes                text[] not null default '{}',
  add column if not exists defects              text,
  add column if not exists testing_notes        text,
  add column if not exists battery_health       text,
  add column if not exists carrier_lock         text,
  add column if not exists activation_lock      text,
  add column if not exists accessories          text,
  add column if not exists box_included         boolean,
  -- private fields: never exposed in public_products, admin RLS only
  add column if not exists serial_imei_private  text,
  add column if not exists purchase_date        date,
  add column if not exists purchase_cost_cents  integer,
  add column if not exists purchase_source      text,
  add column if not exists supplier             text,
  add column if not exists repair_cost_cents      integer not null default 0,
  add column if not exists transport_cost_cents   integer not null default 0,
  add column if not exists advertising_cost_cents integer not null default 0,
  add column if not exists expected_price_cents   integer,
  add column if not exists minimum_price_cents    integer,
  add column if not exists private_notes        text,
  add column if not exists listing_date         date,
  add column if not exists sold_date            date,
  add column if not exists is_test              boolean not null default false;

comment on column public.products.price is
  'List price in integer CENTS. 0 means "contact for price" (column is NOT NULL).';
comment on column public.products.compare_at_price is
  'Compare-at / original price in integer CENTS.';
comment on column public.products.serial_imei_private is
  'PRIVATE device identifier. Admin-only via RLS; never in public_products.';
comment on column public.products.purchase_cost_cents is
  'PRIVATE purchase cost in integer CENTS. Admin-only via RLS.';
comment on column public.products.is_published is
  'Storefront visibility switch. Unverified inventory stays unpublished.';
comment on column public.products.is_test is
  'TEST record. Hard-blocked from publishing by CHECK + public_products filter.';

alter table public.product_images
  add column if not exists is_primary boolean not null default false;
comment on column public.product_images.url is
  'Authoritative image reference: storage path in the private product-images bucket (or external URL).';

alter table public.sell_submissions
  add column if not exists carrier  text,
  add column if not exists defects  text,
  add column if not exists included text;
comment on column public.sell_submissions.asking_price is
  'Customer asking price in integer CENTS.';

-- Constraints (added once; guarded so re-running is safe)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_status_check') then
    alter table public.products add constraint products_status_check check (
      status in ('available','pending','sold','reserved','testing','repair',
                 'parts_only','not_listed','archived'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_money_nonneg') then
    alter table public.products add constraint products_money_nonneg check (
      price >= 0
      and (compare_at_price is null or compare_at_price >= 0)
      and (purchase_cost_cents is null or purchase_cost_cents >= 0)
      and repair_cost_cents >= 0 and transport_cost_cents >= 0
      and advertising_cost_cents >= 0
      and (expected_price_cents is null or expected_price_cents >= 0)
      and (minimum_price_cents is null or minimum_price_cents >= 0)
      and stock >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_test_never_published') then
    alter table public.products add constraint products_test_never_published check (
      not is_test or not is_published);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sell_submissions_status_check') then
    alter table public.sell_submissions add constraint sell_submissions_status_check check (
      status in ('new','contacted','offered','accepted','declined','closed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sell_submissions_money_nonneg') then
    alter table public.sell_submissions add constraint sell_submissions_money_nonneg check (
      asking_price is null or asking_price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pickup_requests_status_check') then
    alter table public.pickup_requests add constraint pickup_requests_status_check check (
      status in ('new','confirmed','completed','cancelled'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_check') then
    alter table public.profiles add constraint profiles_role_check check (
      role in ('customer','admin'));
  end if;
end $$;

create unique index if not exists products_slug_unique
  on public.products (slug)
  where slug is not null and slug <> '';
-- Duplicate serial/IMEI prevention (when present)
create unique index if not exists products_serial_unique
  on public.products (serial_imei_private)
  where serial_imei_private is not null and serial_imei_private <> '';
create index if not exists products_status_published_idx
  on public.products (is_published, status);
create index if not exists product_images_product_idx
  on public.product_images (product_id, sort_order);
create index if not exists sell_submissions_status_idx
  on public.sell_submissions (status, created_at desc);
create index if not exists pickup_requests_status_idx
  on public.pickup_requests (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 3) New Digital Den OS tables (all money integer cents)
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  contact_preference text,
  contact_value      text,
  interests          text,
  consent            boolean not null default false,
  referral_source    text,
  status             text not null default 'new_inquiry',
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.purchases (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.products(id) on delete set null,
  product_title text,
  purchase_date date not null default current_date,
  cost_cents    integer not null check (cost_cents >= 0),
  source        text,
  supplier      text,
  notes         text,
  created_at    timestamptz not null default now()
);
create index if not exists purchases_product_idx on public.purchases (product_id);
create index if not exists purchases_date_idx on public.purchases (purchase_date desc);

create table if not exists public.sales (
  id                    uuid primary key default gen_random_uuid(),
  product_id            uuid references public.products(id) on delete set null,
  customer_id           uuid references public.customers(id) on delete set null,
  product_title         text,
  customer_name         text,
  sale_date             date not null default current_date,
  platform              text not null default 'local',
  sale_price_cents      integer not null check (sale_price_cents >= 0),
  fees_cents            integer not null default 0 check (fees_cents >= 0),
  shipping_cost_cents   integer not null default 0 check (shipping_cost_cents >= 0),
  packaging_cost_cents  integer not null default 0 check (packaging_cost_cents >= 0),
  other_expenses_cents  integer not null default 0 check (other_expenses_cents >= 0),
  cost_basis_cents      integer not null default 0 check (cost_basis_cents >= 0),
  net_profit_cents      integer generated always as
    (sale_price_cents - fees_cents - shipping_cost_cents - packaging_cost_cents
     - other_expenses_cents - cost_basis_cents) stored,
  notes                 text,
  created_at            timestamptz not null default now()
);
create index if not exists sales_product_idx on public.sales (product_id);
create index if not exists sales_date_idx on public.sales (sale_date desc);

create table if not exists public.expenses (
  id           uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category     text not null,
  vendor       text,
  amount_cents integer not null check (amount_cents >= 0),
  product_id   uuid references public.products(id) on delete set null,
  notes        text,
  created_at   timestamptz not null default now()
);
create index if not exists expenses_date_idx on public.expenses (expense_date desc);
create index if not exists expenses_product_idx on public.expenses (product_id);

create table if not exists public.listings (
  id               uuid primary key default gen_random_uuid(),
  product_id       uuid not null references public.products(id) on delete cascade,
  platform         text not null,
  external_url     text,
  list_price_cents integer check (list_price_cents is null or list_price_cents >= 0),
  status           text not null default 'draft',
  listed_date      date,
  created_at       timestamptz not null default now(),
  unique (product_id, platform, status)
);
create index if not exists listings_product_idx on public.listings (product_id);

create table if not exists public.ad_spend (
  id                        uuid primary key default gen_random_uuid(),
  spend_date                date not null default current_date,
  platform                  text not null,
  campaign                  text,
  amount_cents              integer not null check (amount_cents >= 0),
  impressions               integer check (impressions is null or impressions >= 0),
  clicks                    integer check (clicks is null or clicks >= 0),
  messages                  integer check (messages is null or messages >= 0),
  qualified_inquiries       integer check (qualified_inquiries is null or qualified_inquiries >= 0),
  sales_attributed          integer check (sales_attributed is null or sales_attributed >= 0),
  revenue_attributed_cents  integer check (revenue_attributed_cents is null or revenue_attributed_cents >= 0),
  notes                     text,
  created_at                timestamptz not null default now()
);
create index if not exists ad_spend_date_idx on public.ad_spend (spend_date desc);

-- ----------------------------------------------------------------------------
-- 4) Public storefront view: published available/pending ONLY, no private
--    fields (no costs, IMEI/serial, supplier, minimum price, private notes).
--    Owner-rights view (security_invoker = false) so anon can read this
--    filtered projection while base tables stay fully denied. This is
--    intentional; the WHERE clause + column list are the security boundary.
-- ----------------------------------------------------------------------------
create or replace view public.public_products
with (security_invoker = false) as
select p.id, p.slug, p.title, p.short_title, p.category, p.brand, p.model,
       p.storage, p.color, p.condition, p.status, p.summary, p.description,
       p.specs, p.highlights, p.included, p.notes, p.defects, p.testing_notes,
       p.battery_health, p.carrier_lock, p.accessories, p.box_included,
       p.price as price_cents, p.compare_at_price as compare_at_price_cents,
       p.stock, p.featured, p.listing_date, p.created_at,
       coalesce((select jsonb_agg(
                   jsonb_build_object('url', i.url, 'alt', i.alt,
                                      'is_primary', i.is_primary)
                   order by i.is_primary desc, i.sort_order)
                 from public.product_images i where i.product_id = p.id),
                '[]'::jsonb) as images
from public.products p
where p.is_published and not p.is_test
  and p.status in ('available','pending');

-- ----------------------------------------------------------------------------
-- 5) Row Level Security: deny by default, admin allowlist only.
--    Existing permissive policies (public SELECT on products/product_images,
--    "Admins can manage ..." authenticated ALL, anyone-INSERT forms,
--    profiles own-row) are dropped by enumerating pg_policies for these
--    tables, then recreated below in secure form. Re-running is safe.
-- ----------------------------------------------------------------------------
alter table public.admin_allowlist  enable row level security;
alter table public.products         enable row level security;
alter table public.product_images   enable row level security;
alter table public.sell_submissions enable row level security;
alter table public.pickup_requests  enable row level security;
alter table public.profiles         enable row level security;
alter table public.customers        enable row level security;
alter table public.purchases        enable row level security;
alter table public.sales            enable row level security;
alter table public.expenses         enable row level security;
alter table public.listings         enable row level security;
alter table public.ad_spend         enable row level security;

do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('admin_allowlist','products','product_images',
                        'sell_submissions','pickup_requests','profiles',
                        'customers','purchases','sales','expenses',
                        'listings','ad_spend')
  loop
    execute format('drop policy if exists %I on %I.%I',
                   r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Admin full access (allowlisted authenticated users only)
do $$
declare t text;
begin
  foreach t in array array['products','product_images','customers','purchases',
                           'sales','expenses','listings','ad_spend',
                           'sell_submissions','pickup_requests','profiles']
  loop
    execute format('create policy admin_all on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Allowlist: readable only by admins; no insert/update/delete policies, so
-- only the service role / SQL editor can add admins (no self-escalation).
create policy allowlist_read on public.admin_allowlist
  for select to authenticated using (public.is_admin());

-- Public forms: insert-only, must start as 'new', length caps reduce spam.
-- No SELECT policy => submitters cannot read anyone's submissions.
create policy sell_insert on public.sell_submissions
  for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(customer_name) between 1 and 120
    and char_length(customer_email) between 3 and 254
    and char_length(device_type) between 1 and 80
    and char_length(model) between 1 and 160
    and char_length(condition) between 1 and 80
    and (customer_phone is null or char_length(customer_phone) <= 40)
    and (details is null or char_length(details) <= 4000)
    and (defects is null or char_length(defects) <= 2000)
    and coalesce(array_length(photo_urls, 1), 0) <= 12
  );

create policy pickup_insert on public.pickup_requests
  for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(customer_name) between 1 and 120
    and char_length(customer_email) between 3 and 254
    and (customer_phone is null or char_length(customer_phone) <= 40)
    and (preferred_time is null or char_length(preferred_time) <= 120)
    and (message is null or char_length(message) <= 2000)
  );

-- Profiles: own row only, role pinned to 'customer' for self-service
-- (admin access comes from admin_allowlist, never from profiles.role).
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and role = 'customer');
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() and role = 'customer')
  with check (id = auth.uid() and role = 'customer');

-- Table privileges: RLS is the gate, but keep grants minimal too.
revoke all on public.admin_allowlist, public.products, public.product_images,
  public.sell_submissions, public.pickup_requests, public.profiles,
  public.customers, public.purchases, public.sales, public.expenses,
  public.listings, public.ad_spend
  from anon, authenticated;

grant select on public.public_products to anon, authenticated;
grant insert on public.sell_submissions, public.pickup_requests
  to anon, authenticated;
grant select, insert, update, delete
  on public.products, public.product_images, public.customers,
     public.purchases, public.sales, public.expenses, public.listings,
     public.ad_spend, public.sell_submissions, public.pickup_requests
  to authenticated;  -- rows still gated by is_admin() policies above
grant select, insert, update on public.profiles to authenticated;
grant select on public.admin_allowlist to authenticated;

-- ----------------------------------------------------------------------------
-- 6) Storage: BOTH buckets PRIVATE. Draft/unpublished/test product photos
--    are never publicly readable. Published product images are served via
--    short-lived signed URLs (1 hour, generated server-side per request;
--    storefront pages are force-dynamic so URLs are always fresh). Anon may
--    sign/read ONLY objects attached to a published, non-test,
--    available/pending product (is_published_image below). Admins have full
--    access. sell-submissions: anon insert, admin read/delete.
--    product_images.url stores the storage PATH for uploaded photos
--    (external http(s) URLs are also allowed and bypass storage).
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', false)
on conflict (id) do update set public = false;

insert into storage.buckets (id, name, public)
values ('sell-submissions', 'sell-submissions', false)
on conflict (id) do update set public = false;

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (coalesce(qual, '') like '%product-images%'
           or coalesce(with_check, '') like '%product-images%'
           or coalesce(qual, '') like '%sell-submissions%'
           or coalesce(with_check, '') like '%sell-submissions%')
  loop
    execute format('drop policy if exists %I on storage.objects', r.policyname);
  end loop;
end $$;

-- Security-definer helper: is this storage object an image of a published,
-- non-test, available/pending product? (Base tables deny anon, so the check
-- must run with owner rights; it reveals only a boolean.)
create or replace function public.is_published_image(object_name text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.product_images i
    join public.products p on p.id = i.product_id
    where i.url = object_name
      and p.is_published and not p.is_test
      and p.status in ('available', 'pending')
  );
$$;
grant execute on function public.is_published_image(text) to anon, authenticated;

create policy product_images_published_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'product-images'
         and public.is_published_image(name));
create policy product_images_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

create policy sell_photos_insert on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'sell-submissions');
create policy sell_photos_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'sell-submissions' and public.is_admin());
create policy sell_photos_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'sell-submissions' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 7) After applying (dashboard steps, owner): 
--    a) Authentication -> disable public signups (registration not required).
--    b) Create the owner Auth user, then allowlist it (SQL editor):
--         insert into public.admin_allowlist(email) values ('<owner email>')
--         on conflict do nothing;
--    c) Run supabase/tests/rls_test.sql and verify every expectation.
--    Never expose the service-role key; the app needs only the publishable
--    key + RLS.
-- ============================================================================
