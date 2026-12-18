-- ============================================================================
-- Digital Den OS — CLEAN REBUILD of the EMPTY development database
-- Target ONLY: Supabase project dgtechworld-db (ref bxjrsaeklxcxgetyyfdc),
-- branch development/digital-den-os. Owner-approved 2026-12-17.
--
-- Why: legacy schema reconciliation (002) failed against a schema that
-- browser inspection kept misreporting; the dev database contains ZERO
-- business records, so rebuilding clean is simpler and more reliable than
-- preserving duplicate legacy columns (price/original_price, stock/quantity,
-- name/title, ...) forever.
--
-- Safety:
-- * ABORTS if any application table contains rows (guard below).
-- * Drops ONLY application-owned public objects. Managed auth / storage /
--   system schemas are NOT reset or deleted; storage buckets are forced
--   private and storage policies are recreated in secure form.
-- * Single transaction: any error rolls everything back.
-- * Applied history preserved: 001 stays recorded, 002 is a documented
--   no-op, this file is 003.
-- * Rerunning on an empty database rebuilds cleanly (idempotent by design);
--   rerunning once real/test data exists aborts at the guard, by design.
--
-- Conventions: ONE authoritative column per attribute; ALL money is integer
-- CENTS in *_cents columns (price_cents NULL = "contact for price");
-- admin = email in public.admin_allowlist via public.is_admin();
-- anon has NO access to base tables; storefront reads public_products only;
-- TEST records (is_test) can never publish (CHECK + view filter).
-- ============================================================================

begin;

-- gen_random_uuid() is core PostgreSQL 13+; no extension required.

-- ----------------------------------------------------------------------------
-- 0) GUARD: abort if any application table contains records.
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
  n bigint;
begin
  foreach t in array array[
    'ad_spend','admin_allowlist','customers','expenses','listings',
    'pickup_requests','product_images','products','profiles','purchases',
    'sales','sell_submissions']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('select count(*) from public.%I', t) into n;
      if n > 0 then
        raise exception
          'CLEAN REBUILD ABORTED: public.% contains % row(s). '
          'This migration only runs on an empty development database.', t, n;
      end if;
    end if;
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 1) Drop application-owned objects (storage policies first: they depend on
--    is_admin() / is_published_image()).
-- ----------------------------------------------------------------------------
drop policy if exists product_images_admin_delete  on storage.objects;
drop policy if exists product_images_admin_insert  on storage.objects;
drop policy if exists product_images_admin_update  on storage.objects;
drop policy if exists product_images_public_select on storage.objects;
drop policy if exists sell_submissions_admin_delete on storage.objects;
drop policy if exists sell_submissions_admin_select on storage.objects;
drop policy if exists sell_submissions_public_insert on storage.objects;
-- names this migration creates (so a rerun is clean)
drop policy if exists product_images_admin_all   on storage.objects;
drop policy if exists product_images_sign_published on storage.objects;
drop policy if exists sell_photos_admin_all      on storage.objects;
drop policy if exists sell_photos_public_insert  on storage.objects;

drop view if exists public.public_products;

drop table if exists public.ad_spend         cascade;
drop table if exists public.listings         cascade;
drop table if exists public.expenses         cascade;
drop table if exists public.sales            cascade;
drop table if exists public.purchases        cascade;
drop table if exists public.pickup_requests  cascade;
drop table if exists public.product_images   cascade;
drop table if exists public.products         cascade;
drop table if exists public.customers        cascade;
drop table if exists public.sell_submissions cascade;
drop table if exists public.profiles         cascade;
drop table if exists public.admin_allowlist  cascade;

drop function if exists public.is_published_image(text);
drop function if exists public.is_admin();
-- set_updated_at is recreated below; drop for a clean definition.
drop function if exists public.set_updated_at() cascade;

-- ----------------------------------------------------------------------------
-- 2) Helpers
-- ----------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.admin_allowlist (
  email      text primary key check (email = lower(email) and email like '%@%'),
  created_at timestamptz not null default now()
);
comment on table public.admin_allowlist is
  'Emails allowed full admin access. Managed only via SQL editor / service role; no self-service path.';

create function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.admin_allowlist
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3) Tables — one authoritative column per attribute, integer cents
-- ----------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug <> ''),
  title text not null,
  short_title text,
  brand text,
  model text,
  category text not null,
  condition text not null default 'Good',
  storage text,
  color text,
  status text not null default 'testing'
    check (status in ('available','pending','sold','reserved','testing',
                      'repair','parts_only','not_listed','archived')),
  is_published boolean not null default false,
  is_test boolean not null default false,
  summary text not null default '',
  description text,
  highlights text[] not null default '{}',
  included text[] not null default '{}',
  notes text[] not null default '{}',       -- public purchase notes
  defects text,                              -- public, disclosed honestly
  testing_notes text,
  battery_health text,
  carrier text,
  unlocked boolean,
  activation_lock text,
  accessories text,
  box_included boolean,
  specs jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}',
  quantity integer not null default 1 check (quantity >= 0),
  featured boolean not null default false,
  -- money: integer cents; price_cents NULL = "contact for price"
  price_cents integer check (price_cents is null or price_cents >= 0),
  compare_at_price_cents integer
    check (compare_at_price_cents is null or compare_at_price_cents >= 0),
  -- private fields: admin RLS only, never in public_products
  cost_cents integer check (cost_cents is null or cost_cents >= 0),
  expected_price_cents integer
    check (expected_price_cents is null or expected_price_cents >= 0),
  minimum_price_cents integer
    check (minimum_price_cents is null or minimum_price_cents >= 0),
  repair_cost_cents integer not null default 0 check (repair_cost_cents >= 0),
  transport_cost_cents integer not null default 0
    check (transport_cost_cents >= 0),
  advertising_cost_cents integer not null default 0
    check (advertising_cost_cents >= 0),
  imei text,
  serial_number text,
  supplier text,
  purchase_source text,
  purchase_date date,
  private_notes text,
  -- lifecycle / fulfilment
  listing_date date,
  sold_date date,
  published_at timestamptz,
  archived_at timestamptz,
  warranty_days integer check (warranty_days is null or warranty_days >= 0),
  shipping_available boolean not null default false,
  local_pickup_available boolean not null default true,
  location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- TEST records can never become publicly available
  constraint products_test_not_published check (not is_test or not is_published)
);
create unique index products_imei_unique on public.products (imei)
  where imei is not null and imei <> '';
create unique index products_serial_unique on public.products (serial_number)
  where serial_number is not null and serial_number <> '';
create index products_status_idx on public.products (status);
create index products_category_idx on public.products (category);
create index products_published_idx on public.products (is_published, status)
  where is_published;
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  -- authoritative reference: path in the PRIVATE product-images bucket
  -- (external http(s) URLs also allowed; signed URLs are never stored)
  storage_path text not null check (storage_path <> ''),
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id);
create index product_images_path_idx on public.product_images (storage_path);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  address text,
  source text,                    -- referral source
  tags text[] not null default '{}',
  consent boolean not null default false,
  interests text,
  status text not null default 'new_inquiry',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger customers_set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_title text,             -- snapshot at purchase time
  supplier text,
  seller_name text,
  total_cost_cents integer not null default 0 check (total_cost_cents >= 0),
  purchased_at timestamptz not null default now(),
  source text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index purchases_product_idx on public.purchases (product_id);
create trigger purchases_set_updated_at before update on public.purchases
  for each row execute function public.set_updated_at();

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  product_title text,             -- snapshot at sale time
  customer_name text,             -- snapshot at sale time
  channel text not null default 'local',
  sale_price_cents integer not null default 0 check (sale_price_cents >= 0),
  cost_cents integer not null default 0 check (cost_cents >= 0),
  fees_cents integer not null default 0 check (fees_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  packaging_cents integer not null default 0 check (packaging_cents >= 0),
  other_expenses_cents integer not null default 0
    check (other_expenses_cents >= 0),
  net_profit_cents integer generated always as (
    sale_price_cents - fees_cents - shipping_cents - tax_cents
    - packaging_cents - other_expenses_cents - cost_cents
  ) stored,
  sold_at timestamptz not null default now(),
  payment_method text,
  order_reference text,
  quantity integer not null default 1 check (quantity > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sales_product_idx on public.sales (product_id);
create index sales_customer_idx on public.sales (customer_id);
create index sales_sold_at_idx on public.sales (sold_at desc);
create trigger sales_set_updated_at before update on public.sales
  for each row execute function public.set_updated_at();

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text,
  vendor text,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  expense_date date not null default current_date,
  product_id uuid references public.products(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index expenses_product_idx on public.expenses (product_id);
create trigger expenses_set_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  channel text not null,          -- facebook / offerup / website / ebay / ...
  external_id text,
  url text,
  list_price_cents integer
    check (list_price_cents is null or list_price_cents >= 0),
  status text not null default 'draft',
  listed_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, channel, status)
);
create index listings_product_idx on public.listings (product_id);
create trigger listings_set_updated_at before update on public.listings
  for each row execute function public.set_updated_at();

create table public.ad_spend (
  id uuid primary key default gen_random_uuid(),
  channel text not null,          -- meta / offerup / craigslist / ...
  campaign text,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  spend_date date not null default current_date,
  impressions integer check (impressions is null or impressions >= 0),
  clicks integer check (clicks is null or clicks >= 0),
  messages integer check (messages is null or messages >= 0),
  qualified_inquiries integer
    check (qualified_inquiries is null or qualified_inquiries >= 0),
  sales_attributed integer
    check (sales_attributed is null or sales_attributed >= 0),
  revenue_attributed_cents integer
    check (revenue_attributed_cents is null or revenue_attributed_cents >= 0),
  product_id uuid references public.products(id) on delete set null,
  listing_id uuid references public.listings(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger ad_spend_set_updated_at before update on public.ad_spend
  for each row execute function public.set_updated_at();

create table public.sell_submissions (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  device_type text not null,
  brand text,
  model text not null,
  storage text,
  carrier text,
  condition text not null,
  defects text,
  included_accessories text,
  asking_price_cents integer
    check (asking_price_cents is null or asking_price_cents >= 0),
  details text,
  photo_urls text[] not null default '{}',
  status text not null default 'new'
    check (status in ('new','reviewing','offered','accepted','declined','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger sell_submissions_set_updated_at
  before update on public.sell_submissions
  for each row execute function public.set_updated_at();

create table public.pickup_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  preferred_time text,
  message text,
  status text not null default 'new'
    check (status in ('new','confirmed','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger pickup_requests_set_updated_at
  before update on public.pickup_requests
  for each row execute function public.set_updated_at();

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer',
  is_admin boolean not null default false,  -- informational; grants nothing
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4) Public view: published + non-test + available/pending + not archived,
--    approved fields only (no cost/IMEI/serial/supplier/min-price/notes).
-- ----------------------------------------------------------------------------
create view public.public_products as
select p.id, p.slug, p.title, p.short_title, p.brand, p.model, p.category,
       p.condition, p.storage, p.color, p.status, p.summary, p.description,
       p.highlights, p.included, p.notes, p.defects, p.testing_notes,
       p.battery_health, p.carrier, p.unlocked, p.accessories,
       p.box_included, p.specs, p.tags, p.quantity, p.featured,
       p.price_cents, p.compare_at_price_cents, p.warranty_days,
       p.shipping_available, p.local_pickup_available, p.location,
       p.listing_date, p.published_at, p.created_at, p.updated_at,
       coalesce((
         select jsonb_agg(jsonb_build_object(
                  'storage_path', i.storage_path,
                  'alt_text', i.alt_text,
                  'sort_order', i.sort_order,
                  'is_primary', i.is_primary)
                order by i.is_primary desc, i.sort_order)
         from public.product_images i where i.product_id = p.id
       ), '[]'::jsonb) as images
from public.products p
where p.is_published
  and not p.is_test
  and p.status in ('available','pending')
  and p.archived_at is null;

-- Storage signing gate: anon may sign ONLY images of products that are
-- visible in public_products (same predicate, kept in sync deliberately).
create function public.is_published_image(object_name text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.product_images i
    join public.products p on p.id = i.product_id
    where i.storage_path = object_name
      and p.is_published and not p.is_test
      and p.status in ('available','pending')
      and p.archived_at is null
  );
$$;
revoke all on function public.is_published_image(text) from public;
grant execute on function public.is_published_image(text)
  to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5) Row Level Security + privileges — secure from the beginning.
--    Anon: NO base-table access. Authenticated non-admin: same, except
--    own profile row and insert-only public forms. Admin: allowlist only.
-- ----------------------------------------------------------------------------
alter table public.admin_allowlist  enable row level security;
alter table public.products         enable row level security;
alter table public.product_images   enable row level security;
alter table public.customers        enable row level security;
alter table public.purchases        enable row level security;
alter table public.sales            enable row level security;
alter table public.expenses         enable row level security;
alter table public.listings         enable row level security;
alter table public.ad_spend         enable row level security;
alter table public.sell_submissions enable row level security;
alter table public.pickup_requests  enable row level security;
alter table public.profiles         enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.public_products to anon, authenticated;
-- Table privileges for authenticated; RLS below restricts rows to admins
-- (and own-profile / insert-only form exceptions).
grant select, insert, update, delete on
  public.admin_allowlist, public.products, public.product_images,
  public.customers, public.purchases, public.sales, public.expenses,
  public.listings, public.ad_spend, public.sell_submissions,
  public.pickup_requests
  to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant insert on public.sell_submissions, public.pickup_requests
  to anon, authenticated;

-- Admin full access on every application table.
do $$
declare t text;
begin
  foreach t in array array[
    'admin_allowlist','products','product_images','customers','purchases',
    'sales','expenses','listings','ad_spend','sell_submissions',
    'pickup_requests']
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated '
      'using (public.is_admin()) with check (public.is_admin())',
      t || '_admin_all', t);
  end loop;
end $$;

-- Profiles: own row only; role/is_admin pinned so users cannot self-escalate
-- (admins use the admin policy below).
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy profiles_select_own on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (auth.uid() = id and role = 'customer' and is_admin = false);
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = 'customer' and is_admin = false);

-- Public forms: insert-only, status forced to 'new', length caps (anti-spam).
create policy sell_submissions_public_insert on public.sell_submissions
  for insert to anon, authenticated
  with check (
    status = 'new'
    and length(customer_name) between 1 and 200
    and length(customer_email) between 3 and 320
    and length(model) between 1 and 200
    and length(coalesce(details, '')) <= 5000
    and length(coalesce(defects, '')) <= 5000
  );
create policy pickup_requests_public_insert on public.pickup_requests
  for insert to anon, authenticated
  with check (
    status = 'new'
    and length(customer_name) between 1 and 200
    and length(customer_email) between 3 and 320
    and length(coalesce(message, '')) <= 2000
  );

-- ----------------------------------------------------------------------------
-- 6) Storage: private buckets (managed schema untouched except bucket flags
--    + our policies). Draft/unpublished/TEST photos stay private; published
--    images are served via short-lived signed URLs.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', false),
       ('sell-submissions', 'sell-submissions', false)
on conflict (id) do update set public = false;

create policy product_images_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_sign_published on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'product-images'
         and public.is_published_image(name));
create policy sell_photos_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'sell-submissions' and public.is_admin())
  with check (bucket_id = 'sell-submissions' and public.is_admin());
create policy sell_photos_public_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'sell-submissions');

commit;
