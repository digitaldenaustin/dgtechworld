-- ============================================================================
-- Digital Den OS — reconcile LIVE dgtechworld-db schema (2026-12-17)
--
-- WHY THIS EXISTS / ROOT CAUSE
-- Migration 202612170001 reportedly applied "successfully", but a complete
-- live-schema retrieval afterwards does NOT match that file: the live DB has
-- a richer PRE-EXISTING schema (products.price_cents/cost_cents/imei/
-- serial_number/quantity/carrier/unlocked/included_accessories/...,
-- customers.email/phone, sales.channel/sold_at, purchases.total_cost_cents,
-- listings.channel, profiles.is_admin, a differently-shaped
-- public_products view) and is MISSING columns 001 adds (is_published,
-- is_test, short_title, highlights, notes, private_notes, ...). Dangerous
-- pre-existing policies also survived (products_public_select lets anon read
-- the base products table incl. cost_cents/imei/serial_number/supplier;
-- product_images_public_select qual=true; sell/pickup insert with_check=true).
-- 001 as written drops ALL policies on those tables by pg_policies
-- enumeration and creates is_published/is_test + its own view, so the live
-- state cannot have been produced by running 001 as-is against this
-- database (different SQL version, different branch database, or a partial/
-- out-of-band apply). Conclusion: treat the LIVE schema as truth; this
-- migration reconciles it explicitly. Do not edit applied 001.
--
-- AUTHORITATIVE FIELDS (one per attribute; duplicates deprecated, not dropped
-- because they pre-existed — app reads/writes ONLY the authoritative one):
--   list price        products.price_cents        (price/original_price_cents deprecated)
--   compare-at price  products.compare_at_price_cents (compare_at_price deprecated)
--   purchase cost     products.cost_cents         (private)
--   quantity          products.quantity           (stock deprecated)
--   title             products.title              (name deprecated)
--   carrier lock      products.carrier + products.unlocked (no carrier_lock)
--   device IDs        products.imei + products.serial_number (both private)
--   included items    products.included_accessories (text; no included/accessories)
--   product images    product_images.image_url + alt_text (url/alt deprecated)
--   cover image       product_images is_primary row (products.image_url deprecated)
--   sale channel/date sales.channel / sales.sold_at
--   purchase cost     purchases.total_cost_cents / purchased_at
--   customer contact  customers.email / customers.phone; source = referral
--   listing channel   listings.channel / listings.url
--   ad channel        ad_spend.channel            (platform deprecated)
--   sell included     sell_submissions.included_accessories
-- All money integer CENTS. Public reads ONLY public_products (approved
-- fields, published + non-test + available/pending + not archived).
-- Wrapped in a transaction: any failure rolls the whole migration back.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 0) Type reconciliation: included_accessories must be TEXT (app writes a
--    comma-joined list). If live type is an array, convert losslessly.
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  select data_type into t from information_schema.columns
   where table_schema='public' and table_name='products'
     and column_name='included_accessories';
  if t = 'ARRAY' then
    alter table public.products alter column included_accessories type text
      using array_to_string(included_accessories, ', ');
  end if;
  select data_type into t from information_schema.columns
   where table_schema='public' and table_name='sell_submissions'
     and column_name='included_accessories';
  if t = 'ARRAY' then
    alter table public.sell_submissions alter column included_accessories type text
      using array_to_string(included_accessories, ', ');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 1) Missing Digital Den columns (absent live despite 001)
-- ----------------------------------------------------------------------------
alter table public.products
  add column if not exists is_published         boolean not null default false,
  add column if not exists is_test              boolean not null default false,
  add column if not exists short_title          text,
  add column if not exists highlights           text[] not null default '{}',
  add column if not exists notes                text[] not null default '{}',
  add column if not exists private_notes        text,
  add column if not exists expected_price_cents integer,
  add column if not exists minimum_price_cents  integer,
  add column if not exists repair_cost_cents      integer not null default 0,
  add column if not exists transport_cost_cents   integer not null default 0,
  add column if not exists advertising_cost_cents integer not null default 0,
  add column if not exists purchase_date        date,
  add column if not exists purchase_source      text,
  add column if not exists listing_date         date,
  add column if not exists sold_date            date,
  add column if not exists activation_lock      text,
  add column if not exists box_included         boolean;

-- Genuinely-missing functional columns on pre-existing business tables
-- (app features with no live equivalent; NOT duplicates of live fields).
alter table public.customers
  add column if not exists consent   boolean not null default false,
  add column if not exists interests text,
  add column if not exists status    text not null default 'new_inquiry';
alter table public.sales
  add column if not exists product_title        text,
  add column if not exists customer_name        text,
  add column if not exists packaging_cost_cents integer not null default 0,
  add column if not exists other_expenses_cents integer not null default 0;
alter table public.purchases
  add column if not exists product_id    uuid references public.products(id) on delete set null,
  add column if not exists product_title text,
  add column if not exists source        text;
alter table public.expenses
  add column if not exists vendor     text,
  add column if not exists product_id uuid references public.products(id) on delete set null;
alter table public.listings
  add column if not exists list_price_cents integer,
  add column if not exists listed_date      date;
alter table public.ad_spend
  add column if not exists messages                 integer,
  add column if not exists qualified_inquiries      integer,
  add column if not exists sales_attributed         integer,
  add column if not exists revenue_attributed_cents integer;

-- sales.net_profit_cents: generated, only if absent (live has none)
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='sales'
                   and column_name='net_profit_cents') then
    alter table public.sales add column net_profit_cents integer
      generated always as (
        coalesce(sale_price_cents,0) - coalesce(fees_cents,0)
        - coalesce(shipping_cents,0) - coalesce(tax_cents,0)
        - coalesce(packaging_cost_cents,0) - coalesce(other_expenses_cents,0)
        - coalesce(cost_cents,0)) stored;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 2) One-time backfills from deprecated duplicates (no-op on empty tables),
--    then deprecation comments. Authoritative fields win when both set.
-- ----------------------------------------------------------------------------
update public.products set
  price_cents           = coalesce(price_cents, nullif(price,0)),
  compare_at_price_cents= coalesce(compare_at_price_cents, compare_at_price, original_price_cents),
  quantity              = coalesce(quantity, stock, 1),
  title                 = coalesce(nullif(title,''), name),
  is_published          = is_published or published_at is not null
where price_cents is null or compare_at_price_cents is null
   or quantity is null or coalesce(title,'') = '' or published_at is not null;

update public.product_images set
  image_url = coalesce(nullif(image_url,''), nullif(url,'')),
  alt_text  = coalesce(alt_text, alt)
where coalesce(image_url,'') = '' or alt_text is null;

comment on column public.products.price is 'DEPRECATED duplicate. Authoritative: price_cents (integer cents).';
comment on column public.products.compare_at_price is 'DEPRECATED duplicate. Authoritative: compare_at_price_cents.';
comment on column public.products.original_price_cents is 'DEPRECATED duplicate. Authoritative: compare_at_price_cents.';
comment on column public.products.stock is 'DEPRECATED duplicate. Authoritative: quantity.';
comment on column public.products.name is 'DEPRECATED duplicate. Authoritative: title.';
comment on column public.products.image_url is 'DEPRECATED cover duplicate. Authoritative: product_images (is_primary).';
comment on column public.products.cost_cents is 'PRIVATE purchase cost, integer cents. Admin-only via RLS.';
comment on column public.products.imei is 'PRIVATE device identifier. Admin-only via RLS; never in public_products.';
comment on column public.products.serial_number is 'PRIVATE device identifier. Admin-only via RLS; never in public_products.';
comment on column public.products.is_published is 'Storefront visibility switch (published_at kept in sync by app). Unverified inventory stays unpublished.';
comment on column public.products.is_test is 'TEST record. Hard-blocked from publishing by CHECK + public_products filter.';
comment on column public.product_images.url is 'DEPRECATED duplicate. Authoritative: image_url (storage path in private product-images bucket, or external URL).';
comment on column public.product_images.alt is 'DEPRECATED duplicate. Authoritative: alt_text.';
comment on column public.ad_spend.platform is 'DEPRECATED duplicate. Authoritative: channel.';
comment on column public.profiles.is_admin is 'Compatibility only; grants NOTHING. Admin = admin_allowlist via is_admin().';
comment on column public.profiles.role is 'Compatibility only; grants NOTHING. Admin = admin_allowlist via is_admin().';

-- ----------------------------------------------------------------------------
-- 3) Constraints + indexes. CHECKs added NOT VALID (enforced on new writes
--    immediately) then validated; if legacy rows violate, validation is
--    skipped with a NOTICE instead of failing the whole migration — fix the
--    rows, then VALIDATE CONSTRAINT manually. Tables were empty at audit.
-- ----------------------------------------------------------------------------
do $$
declare c record;
begin
  for c in select * from (values
    ('products','products_status_check',
     $q$status in ('available','pending','sold','reserved','testing','repair','parts_only','not_listed','archived')$q$),
    ('products','products_money_nonneg',
     $q$(price_cents is null or price_cents>=0) and (compare_at_price_cents is null or compare_at_price_cents>=0)
        and (cost_cents is null or cost_cents>=0) and repair_cost_cents>=0 and transport_cost_cents>=0
        and advertising_cost_cents>=0 and (expected_price_cents is null or expected_price_cents>=0)
        and (minimum_price_cents is null or minimum_price_cents>=0) and coalesce(quantity,0)>=0$q$),
    ('products','products_test_never_published', $q$not is_test or not is_published$q$),
    ('sell_submissions','sell_submissions_status_check',
     $q$status in ('new','contacted','offered','accepted','declined','closed')$q$),
    ('sell_submissions','sell_submissions_money_nonneg',
     $q$asking_price is null or asking_price>=0$q$),
    ('pickup_requests','pickup_requests_status_check',
     $q$status in ('new','confirmed','completed','cancelled')$q$),
    ('profiles','profiles_role_check', $q$role in ('customer','admin')$q$),
    ('sales','sales_money_nonneg',
     $q$coalesce(sale_price_cents,0)>=0 and coalesce(fees_cents,0)>=0 and coalesce(shipping_cents,0)>=0
        and coalesce(tax_cents,0)>=0 and coalesce(cost_cents,0)>=0$q$),
    ('purchases','purchases_money_nonneg', $q$coalesce(total_cost_cents,0)>=0$q$),
    ('expenses','expenses_money_nonneg', $q$coalesce(amount_cents,0)>=0$q$),
    ('ad_spend','ad_spend_money_nonneg', $q$coalesce(amount_cents,0)>=0$q$),
    ('listings','listings_money_nonneg', $q$list_price_cents is null or list_price_cents>=0$q$)
  ) as v(tbl, con, expr)
  loop
    if not exists (select 1 from pg_constraint where conname = c.con) then
      execute format('alter table public.%I add constraint %I check (%s) not valid',
                     c.tbl, c.con, c.expr);
    end if;
    begin
      execute format('alter table public.%I validate constraint %I', c.tbl, c.con);
    exception when others then
      raise notice 'Constraint % not validated (legacy rows?): %', c.con, sqlerrm;
    end;
  end loop;
end $$;

create unique index if not exists products_imei_unique
  on public.products (imei) where imei is not null and imei <> '';
create unique index if not exists products_serial_number_unique
  on public.products (serial_number) where serial_number is not null and serial_number <> '';
create index if not exists products_published_status_idx
  on public.products (is_published, status) where archived_at is null;
create index if not exists product_images_product_idx
  on public.product_images (product_id, sort_order);
create index if not exists sales_sold_at_idx on public.sales (sold_at desc);
create index if not exists sales_product_idx on public.sales (product_id);
create index if not exists purchases_purchased_at_idx on public.purchases (purchased_at desc);
create index if not exists purchases_product_idx on public.purchases (product_id);
create index if not exists expenses_date_idx on public.expenses (expense_date desc);
create index if not exists ad_spend_date_idx on public.ad_spend (spend_date desc);
create index if not exists listings_product_idx on public.listings (product_id);
create unique index if not exists listings_product_channel_status_unique
  on public.listings (product_id, channel, status);
create index if not exists customers_email_idx on public.customers (email);
create index if not exists sell_submissions_status_idx
  on public.sell_submissions (status, created_at desc);
create index if not exists pickup_requests_status_idx
  on public.pickup_requests (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 4) Public view: DROP + recreate (column set changes; create-or-replace
--    cannot drop/reorder columns). Approved fields ONLY — no cost_cents,
--    imei, serial_number, supplier, source, purchase_id, sku, location,
--    store_*, minimum/expected price, private_notes.
-- ----------------------------------------------------------------------------
drop view if exists public.public_products;
create view public.public_products
with (security_invoker = false) as
select p.id, p.slug, p.title, p.short_title, p.brand, p.model, p.category,
       p.condition, p.condition_grade, p.storage, p.color, p.carrier,
       p.unlocked, p.summary, p.description, p.specs, p.highlights, p.notes,
       p.included_accessories, p.defects, p.testing_notes, p.battery_health,
       p.activation_lock, p.box_included, p.tags,
       p.price_cents, p.compare_at_price_cents, p.quantity, p.status,
       p.featured, p.shipping_available, p.local_pickup_available,
       p.warranty_days, p.listing_date, p.published_at,
       p.created_at, p.updated_at,
       coalesce((select jsonb_agg(
                   jsonb_build_object(
                     'url', coalesce(nullif(i.image_url,''), i.url),
                     'alt', coalesce(i.alt_text, i.alt),
                     'is_primary', i.is_primary)
                   order by i.is_primary desc, i.sort_order)
                 from public.product_images i
                 where i.product_id = p.id
                   and coalesce(nullif(i.image_url,''), i.url) is not null),
                '[]'::jsonb) as images
from public.products p
where p.is_published and not p.is_test
  and p.status in ('available','pending')
  and p.archived_at is null;

-- is_published_image must match the view logic exactly, and match the
-- authoritative image_url (legacy url accepted during transition).
create or replace function public.is_published_image(object_name text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.product_images i
    join public.products p on p.id = i.product_id
    where object_name in (i.image_url, i.url)
      and p.is_published and not p.is_test
      and p.status in ('available','pending')
      and p.archived_at is null
  );
$$;
grant execute on function public.is_published_image(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5) SECURITY: drop EVERY existing policy on public tables (incl. the
--    dangerous products_public_select / product_images_public_select /
--    with_check=true form inserts), then recreate the secure set.
--    admin_allowlist + is_admin() already exist live; ensure anyway.
-- ----------------------------------------------------------------------------
create table if not exists public.admin_allowlist (
  email text primary key, created_at timestamptz not null default now());
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admin_allowlist
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')));
$$;
grant execute on function public.is_admin() to anon, authenticated;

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
  for r in select schemaname, tablename, policyname from pg_policies
           where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on %I.%I',
                   r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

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

create policy allowlist_read on public.admin_allowlist
  for select to authenticated using (public.is_admin());

-- Public forms: insert-only, forced 'new', length caps. No SELECT policy.
create policy sell_insert on public.sell_submissions
  for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(coalesce(customer_name,'')) between 1 and 120
    and char_length(coalesce(customer_email,'')) between 3 and 254
    and char_length(coalesce(device_type,'')) between 1 and 80
    and char_length(coalesce(model,'')) between 1 and 160
    and char_length(coalesce(condition,'')) between 1 and 80
    and (customer_phone is null or char_length(customer_phone) <= 40)
    and (details is null or char_length(details) <= 4000)
    and (defects is null or char_length(defects) <= 2000)
    and coalesce(array_length(photo_urls,1),0) <= 12
  );
create policy pickup_insert on public.pickup_requests
  for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(coalesce(customer_name,'')) between 1 and 120
    and char_length(coalesce(customer_email,'')) between 3 and 254
    and (customer_phone is null or char_length(customer_phone) <= 40)
    and (preferred_time is null or char_length(preferred_time) <= 120)
    and (message is null or char_length(message) <= 2000)
  );

-- Profiles: own row only; role/is_admin pinned — no self-escalation.
-- (Admins use admin_all above; profiles.role/is_admin grant nothing.)
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and role = 'customer' and coalesce(is_admin,false) = false);
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() and role = 'customer' and coalesce(is_admin,false) = false)
  with check (id = auth.uid() and role = 'customer' and coalesce(is_admin,false) = false);

-- Minimal grants (RLS is the real gate).
revoke all on public.admin_allowlist, public.products, public.product_images,
  public.sell_submissions, public.pickup_requests, public.profiles,
  public.customers, public.purchases, public.sales, public.expenses,
  public.listings, public.ad_spend
  from anon, authenticated;
grant select on public.public_products to anon, authenticated;
grant insert on public.sell_submissions, public.pickup_requests to anon, authenticated;
grant select, insert, update, delete
  on public.products, public.product_images, public.customers,
     public.purchases, public.sales, public.expenses, public.listings,
     public.ad_spend, public.sell_submissions, public.pickup_requests
  to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.admin_allowlist to authenticated;

-- Storage policies/buckets were verified secure live (both private);
-- ensure buckets stay private without touching their policies.
update storage.buckets set public = false
 where id in ('product-images','sell-submissions');

commit;
-- After apply: run supabase/tests/rls_test.sql; verify pg_policies has no
-- *_public_select and no with_check=true; confirm view excludes TEST rows.
