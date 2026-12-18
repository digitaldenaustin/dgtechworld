-- ============================================================================
-- RLS security tests for the adapted Digital Den OS schema.
-- Run in the Supabase SQL Editor (dgtechworld-db) AFTER applying
-- supabase/migrations/202612170002_reconcile_live_schema.sql, or against local `supabase start`.
-- Role switching mimics PostgREST: `set role` + request.jwt.claims GUC.
-- Every expectation is noted; ANY deviation = policy bug, stop and fix.
-- Test rows are labeled TEST and removed at the end (cleanup section).
-- Money is integer cents everywhere (29900 = $299.00).
-- NOTE: expected-error statements will abort a single-transaction run in some
-- editors; run section by section if needed and compare each result.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- SETUP (runs as postgres / SQL-editor role, bypasses RLS)
-- Replace owner@example.com with the real allowlisted admin email to also
-- verify the live admin account; keep the example for a pure policy test.
-- ---------------------------------------------------------------------------
insert into public.admin_allowlist(email) values ('owner@example.com')
on conflict (email) do nothing;

insert into public.products
  (slug, title, category, brand, condition, status, is_published,
   price_cents, cost_cents, minimum_price_cents, imei,
   private_notes, summary)
values
  ('test-ps5', 'TEST PS5 Disc Edition', 'Gaming', 'Sony', 'Excellent',
   'available', true, 29900, 18000, 27000, 'TEST-IMEI-SECRET-1',
   'TEST private note', 'TEST published item'),
  ('test-hidden', 'TEST Hidden Item', 'Gaming', 'Sony', 'Good',
   'testing', false, 10000, 5000, 9000, 'TEST-IMEI-SECRET-2',
   'TEST private note', 'TEST unpublished item'),
  ('test-pending', 'TEST Pending Item', 'Phones', 'Apple', 'Good',
   'pending', true, 59900, 40000, 55000, 'TEST-IMEI-SECRET-3',
   'TEST private note', 'TEST pending item')
on conflict (slug) do nothing;

insert into public.product_images (product_id, image_url, alt_text, sort_order, is_primary)
select id, 'https://example.invalid/test-ps5.jpg', 'TEST PS5', 0, true
from public.products where slug = 'test-ps5';

-- TEST-flagged record: must be impossible to publish
insert into public.products
  (slug, title, category, brand, condition, status, is_published, is_test,
   price_cents, summary)
values ('test-flagged', 'TEST Flagged Item', 'Gaming', 'Sony', 'Good',
        'available', false, true, 19900, 'TEST is_test record')
on conflict (slug) do nothing;

insert into public.customers (name, email, consent)
values ('TEST Customer', 'test@example.com', false);

-- ---------------------------------------------------------------------------
-- 1) ANONYMOUS VISITOR
-- ---------------------------------------------------------------------------
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- expect: test-ps5 and test-pending ONLY (published available/pending),
-- price_cents 29900 / 59900, images jsonb with url; NO cost/IMEI columns exist
select slug, status, price_cents, images from public.public_products
where slug like 'test-%' order by slug;

-- expect: permission denied (base table is fully revoked for anon)
select slug, cost_cents, imei, serial_number, supplier from public.products;
select * from public.customers;          -- expect: permission denied
select * from public.sales;              -- expect: permission denied
select * from public.purchases;          -- expect: permission denied
select * from public.expenses;           -- expect: permission denied
select * from public.ad_spend;           -- expect: permission denied
select * from public.admin_allowlist;    -- expect: permission denied
select * from public.sell_submissions;   -- expect: permission denied
select * from public.pickup_requests;    -- expect: permission denied
select * from public.profiles;           -- expect: permission denied

-- expect: succeeds (insert-only public form, status forced to 'new',
-- asking_price in cents: 25000 = $250)
insert into public.sell_submissions
  (customer_name, customer_email, device_type, brand, model, condition,
   asking_price, status)
values ('TEST Seller', 'seller@example.com', 'Phone', 'Apple',
        'TEST iPhone 13', 'Good', 25000, 'new');

-- expect: RLS violation (cannot self-approve / set a non-new status)
insert into public.sell_submissions
  (customer_name, customer_email, device_type, model, condition, status)
values ('TEST Seller', 'seller@example.com', 'Phone', 'TEST iPhone 13',
        'Good', 'accepted');

-- expect: succeeds (pickup request, insert-only)
insert into public.pickup_requests (customer_name, customer_email, message)
values ('TEST Buyer', 'buyer@example.com', 'TEST pickup request');

-- expect: permission denied (anon cannot write products)
insert into public.products (slug, title, category, condition, price_cents)
values ('test-evil', 'TEST Evil', 'Phones', 'Good', 100);
update public.products set price_cents = 1 where slug = 'test-ps5';  -- expect: denied
delete from public.products where slug = 'test-ps5';           -- expect: denied

reset role;

-- ---------------------------------------------------------------------------
-- 2) AUTHENTICATED NON-ADMIN (signed in, NOT on the allowlist)
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000001","email":"stranger@example.com","role":"authenticated"}',
  true);

select * from public.products;           -- expect: 0 rows (RLS, no admin)
select * from public.customers;          -- expect: 0 rows
select * from public.sales;              -- expect: 0 rows
select * from public.admin_allowlist;    -- expect: 0 rows
select slug, price_cents from public.public_products
where slug like 'test-%';                -- expect: same 2 public rows as anon

-- expect: RLS violation (non-admin cannot create inventory)
insert into public.products (slug, title, category, condition, price_cents)
values ('test-evil-2', 'TEST Evil 2', 'Phones', 'Good', 100);
update public.products set is_published = true where slug = 'test-hidden';
  -- expect: 0 rows updated (invisible to non-admin)

-- expect: permission denied / RLS violation (no allowlist self-escalation)
insert into public.admin_allowlist(email) values ('stranger@example.com');

-- expect: RLS violation (profiles role cannot be self-escalated; needs a real
-- auth.users row for the FK in a live project — an FK error also proves the
-- row was not created)
insert into public.profiles (id, email, role, is_admin)
values ('00000000-0000-0000-0000-000000000001', 'stranger@example.com', 'admin', true);

reset role;

-- ---------------------------------------------------------------------------
-- 3) ADMIN (allowlisted email)
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000002","email":"owner@example.com","role":"authenticated"}',
  true);

-- expect: all 3 TEST rows incl. private fields
select slug, price_cents, cost_cents, imei, serial_number
from public.products where slug like 'test-%' order by slug;

-- expect: sees form submissions + customers
select customer_name, model, asking_price, status
from public.sell_submissions where customer_name = 'TEST Seller';
select name from public.customers where name = 'TEST Customer';

-- expect: sale insert works and net_profit_cents is generated
-- (39900 - 0 - 0 - 0 - 0 - 26000 = 13900)
insert into public.sales
  (product_id, product_title, channel, sale_price_cents, cost_cents)
select id, title, 'local', 39900, 26000
from public.products where slug = 'test-ps5';
select product_title, sale_price_cents, cost_cents, net_profit_cents
from public.sales where product_title like 'TEST%';
-- expect: net_profit_cents = 13900

-- expect: CHECK violation (is_test can never be published, even by admin)
update public.products set is_published = true where slug = 'test-flagged';

-- mark sold: availability must leave the storefront immediately
update public.products set status = 'sold', is_published = false,
  sold_date = current_date
where slug = 'test-ps5';                 -- expect: 1 row updated

reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select slug from public.public_products where slug like 'test-%';
-- expect: test-pending ONLY (test-ps5 sold/unpublished, test-hidden never shown)
reset role;

-- ---------------------------------------------------------------------------
-- 3b) POLICY AUDIT (postgres role): expect ZERO rows — no public base-table
--     select, no with_check=true form inserts (the pre-002 live danger).
-- ---------------------------------------------------------------------------
select tablename, policyname, cmd, qual, with_check from pg_policies
where schemaname='public'
  and (policyname like '%public_select%' or with_check = 'true');

-- ---------------------------------------------------------------------------
-- 4) STORAGE expectations (verify via dashboard/API): BOTH buckets private.
--    Anon can create a signed URL / read ONLY images of published, non-test,
--    available/pending products (is_published_image policy); draft,
--    unpublished, sold and TEST product photos must be denied to anon and
--    non-admin authenticated users. Only allowlisted admins can
--    upload/update/delete product images. sell-submissions: anon upload,
--    admin-only read/delete.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- CLEANUP (postgres / SQL-editor role): remove only the TEST records.
-- ---------------------------------------------------------------------------
delete from public.sales where product_title like 'TEST%';
delete from public.product_images
  where product_id in (select id from public.products where slug like 'test-%');
delete from public.products where slug like 'test-%';
delete from public.customers where name = 'TEST Customer';
delete from public.sell_submissions where customer_name = 'TEST Seller';
delete from public.pickup_requests where customer_name = 'TEST Buyer';
-- Keep or remove the example allowlist row depending on whether
-- owner@example.com was replaced with the real admin email above:
-- delete from public.admin_allowlist where email = 'owner@example.com';
