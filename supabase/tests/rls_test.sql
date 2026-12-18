-- ============================================================================
-- RLS security tests — CLEAN schema (migration 202612170003_clean_rebuild).
-- Run in Supabase SQL Editor (dgtechworld-db) AFTER 003 applies, section by
-- section (expected-error statements abort single-transaction runs).
-- Money is integer cents. TEST rows are removed in the cleanup section.
-- Policy audit expectation: ZERO policies named *_public_select and ZERO
-- with_check = 'true' in public/storage.
-- ============================================================================

-- SETUP (postgres role, bypasses RLS). Replace owner@example.com with the
-- real allowlisted admin email to verify the live admin account too.
insert into public.admin_allowlist(email) values ('owner@example.com')
on conflict (email) do nothing;

insert into public.products
  (slug, title, category, brand, condition, status, is_published, is_test,
   price_cents, cost_cents, minimum_price_cents, imei, private_notes, summary)
values
  ('test-ps5', 'TEST PS5 Disc Edition', 'Gaming', 'Sony', 'Excellent',
   'available', true, false, 29900, 18000, 27000, '111111111111111',
   'TEST private note', 'TEST published item'),
  ('test-hidden', 'TEST Hidden Item', 'Gaming', 'Sony', 'Good',
   'testing', false, false, 10000, 5000, 9000, '222222222222222',
   'TEST private note', 'TEST unpublished item'),
  ('test-only', 'TEST Only Item', 'Phones', 'Apple', 'Good',
   'available', false, true, 59900, 40000, 55000, '333333333333333',
   'TEST private note', 'TEST record, can never publish')
on conflict (slug) do nothing;

insert into public.product_images (product_id, storage_path, alt_text, sort_order, is_primary)
select id, 'test/test-ps5.jpg', 'TEST PS5', 0, true
from public.products where slug = 'test-ps5';

insert into public.sales (channel, sale_price_cents, cost_cents)
values ('local', 39900, 26000);
-- EXPECT: net_profit_cents = 13900
select net_profit_cents from public.sales order by created_at desc limit 1;

-- EXPECT: ERROR (products_test_not_published CHECK)
update public.products set is_published = true where slug = 'test-only';

-- Policy audit. EXPECT: 0 rows.
select schemaname, tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname in ('public','storage')
  and (policyname like '%public_select' or coalesce(with_check,'') = 'true');

-- Buckets. EXPECT: both public = false.
select id, public from storage.buckets
where id in ('product-images','sell-submissions');

-- ---------------------------------------------------------------------------
-- ANON: view only, no base tables, insert-only forms
-- ---------------------------------------------------------------------------
set role anon;
-- EXPECT: only test-ps5, and no cost_cents/imei columns exist in the view
select slug, price_cents from public.public_products where slug like 'test-%';
-- EXPECT: ERROR permission denied
select * from public.products;
-- EXPECT: ERROR permission denied
select * from public.customers;
-- EXPECT: success (status defaults to 'new')
insert into public.sell_submissions
  (customer_name, customer_email, device_type, model, condition, asking_price_cents)
values ('TEST Seller', 'test@example.com', 'Phone', 'iPhone 15', 'Good', 40000);
-- EXPECT: ERROR (RLS with_check: status must be 'new')
insert into public.sell_submissions
  (customer_name, customer_email, device_type, model, condition, status)
values ('TEST Seller', 'test@example.com', 'Phone', 'iPhone 15', 'Good', 'accepted');
-- EXPECT: true for published image, false otherwise
select public.is_published_image('test/test-ps5.jpg') as published_img,
       public.is_published_image('test/nope.jpg') as other_img;
reset role;

-- ---------------------------------------------------------------------------
-- NON-ADMIN authenticated: sees nothing private
-- ---------------------------------------------------------------------------
set role authenticated;
set request.jwt.claims = '{"email":"stranger@example.com","role":"authenticated"}';
-- EXPECT: 0
select count(*) from public.products;
-- EXPECT: ERROR (RLS)
insert into public.products (slug, title, category) values ('test-evil','x','Phones');
reset role;
reset request.jwt.claims;

-- ---------------------------------------------------------------------------
-- ADMIN authenticated (allowlisted): full access
-- ---------------------------------------------------------------------------
set role authenticated;
set request.jwt.claims = '{"email":"owner@example.com","role":"authenticated"}';
-- EXPECT: >= 3 (all TEST products incl. hidden/test-only)
select count(*) from public.products where slug like 'test-%';
reset role;
reset request.jwt.claims;

-- ---------------------------------------------------------------------------
-- CLEANUP (postgres role): remove only TEST records created above
-- ---------------------------------------------------------------------------
delete from public.sales where channel = 'local' and sale_price_cents = 39900
  and cost_cents = 26000 and product_id is null;
delete from public.sell_submissions where customer_email = 'test@example.com';
delete from public.products where slug in ('test-ps5','test-hidden','test-only');
delete from public.admin_allowlist where email = 'owner@example.com';
