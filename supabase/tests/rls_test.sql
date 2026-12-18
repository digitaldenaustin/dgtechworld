-- RLS policy tests — run against a LOCAL Supabase (`supabase start`) or a dev
-- project SQL editor. NOT run against production. These simulate anon vs admin
-- by setting the JWT claims GUC the way PostgREST does.
-- Expected results are noted per query; any deviation = policy bug, stop.
--
-- Setup (as postgres/service role):
--   insert into public.admin_allowlist(email) values ('owner@example.com');
--   insert into public.products(slug,title,category,brand,status,is_published,
--     list_price,purchase_cost,serial_imei_private)
--   values ('test-ps5','TEST PS5','Gaming','Sony','available',true,299,150,'SECRET123'),
--          ('test-hidden','TEST Hidden','Gaming','Sony','testing',false,100,50,'SECRET456');

-- 1) ANON: sees only published available/pending, no private columns exist in view
set role anon;
select slug, price from public.public_products;        -- expect: test-ps5 only
select * from public.products;                          -- expect: permission denied / 0 rows
select * from public.sales;                             -- expect: permission denied / 0 rows
select * from public.customers;                         -- expect: permission denied / 0 rows
insert into public.sell_submissions(model, contact_value)
  values ('iPhone 13','test@example.com');              -- expect: succeeds
select * from public.sell_submissions;                  -- expect: 0 rows (cannot read back)
reset role;

-- 2) AUTHENTICATED NON-ADMIN: no product access
set role authenticated;
select set_config('request.jwt.claims',
  '{"email":"stranger@example.com","role":"authenticated"}', true);
select * from public.products;                          -- expect: 0 rows
insert into public.products(slug,title,category,brand)
  values ('evil','Evil','Phones','X');                  -- expect: RLS violation
reset role;

-- 3) ADMIN (allowlisted): full access incl. private fields
set role authenticated;
select set_config('request.jwt.claims',
  '{"email":"owner@example.com","role":"authenticated"}', true);
select slug, purchase_cost, serial_imei_private from public.products; -- expect: both rows
update public.products set status='sold', is_published=false
  where slug='test-ps5';                                -- expect: succeeds
reset role;
set role anon;
select slug from public.public_products;                -- expect: empty (sold/unpublished)
reset role;
