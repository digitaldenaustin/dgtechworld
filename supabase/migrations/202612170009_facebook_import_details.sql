-- Retrieved 2026-12-17 (read-only) from owner's Facebook Marketplace listings.
-- Update the six existing facebook_marketplace imports in place (matched by
-- source + title pattern, or external_listing_url once set): no duplicates,
-- availability owner-verified, still unpublished until exact-item photos are
-- imported and verified (publish guard). Purchase costs stay unknown
-- (cost_cents untouched/NULL, cost_verified false) -- never $0 profit.
-- Customer copy uses Austin-area pickup (exact location shared once arranged),
-- replacing the listings' North Austin wording. Idempotent; dev DB only.
begin;

-- Preserve Marketplace saves alongside views/inquiries (006).
alter table public.listings
  add column if not exists saves integer not null default 0 check (saves >= 0);

-- 1) Samsung Galaxy Z Fold7 256GB Unlocked -- $750 -- Used-good
update public.products set
  title = 'Samsung Galaxy Z Fold7 256GB Unlocked',
  brand = 'Samsung', model = 'Galaxy Z Fold7', category = 'Phones',
  condition = 'Good', storage = '256GB', color = 'Silver Shadow',
  price_cents = 75000, status = 'available', is_published = false,
  availability_verified = true, source = 'facebook_marketplace',
  original_listing_date = date '2026-12-17',
  external_listing_url = 'https://www.facebook.com/marketplace/item/3545436025615798/',
  unlocked = true, carrier = 'Factory unlocked — No SIM Restrictions',
  box_included = true,
  summary = '256GB, 12GB RAM, Silver Shadow, factory unlocked, original box included.',
  description = 'Samsung Galaxy Z Fold7 – 256GB – Factory Unlocked. 256GB storage, 12GB RAM, Silver Shadow. Fully unlocked for all carriers. Includes original box. You are welcome to inspect and test before purchasing.'
    || E'\nFactory unlocked for all carriers — No SIM Restrictions.'
    || E'\nDesbloqueado para todas las compañías — Sin restricciones de SIM.'
    || E'\nAustin-area pickup; exact location shared once arranged. Cash only, price firm. No trades, offers or holds. First come, first served.',
  highlights = array['256GB storage','12GB RAM','Silver Shadow','Factory unlocked for all carriers','Original box included'],
  included = array['Phone','Original box'],
  specs = '{"Storage":"256GB","RAM":"12GB","Color":"Silver Shadow","Carrier":"Factory unlocked — No SIM Restrictions"}'::jsonb,
  local_pickup_available = true, shipping_available = false
where source = 'facebook_marketplace'
  and (title ilike '%z fold7%' or external_listing_url like '%3545436025615798%');

-- 2) PS5 Pro 2TB with 2 Controllers -- $900 -- Used-good
update public.products set
  title = 'PS5 Pro 2TB with 2 Controllers',
  brand = 'Sony', model = 'PlayStation 5 Pro', category = 'Gaming',
  condition = 'Good', storage = '2TB',
  price_cents = 90000, status = 'available', is_published = false,
  availability_verified = true, source = 'facebook_marketplace',
  original_listing_date = date '2026-12-17',
  external_listing_url = 'https://www.facebook.com/marketplace/item/1554648019825723/',
  summary = 'PS5 Pro 2TB Digital Edition with two DualSense controllers, power and HDMI cables.',
  description = 'Sony PlayStation 5 Pro – 2TB SSD + 2 Controllers. PS5 Pro 2TB Digital Edition with two original DualSense controllers; power cable and HDMI included. Excellent condition – clean, fully tested, works perfectly. Factory reset and ready for a new owner. No issues, no repairs, no overheating. Can be tested before purchasing.'
    || E'\nAustin-area pickup; exact location shared once arranged. Cash only, price firm. No trades, offers or holds. First come, first served.',
  highlights = array['2TB SSD','Digital Edition','Two original DualSense controllers','Fully tested, factory reset'],
  included = array['PS5 Pro console','2 DualSense controllers','Power cable','HDMI cable'],
  testing_notes = 'Clean, fully tested, works perfectly; factory reset. No issues, no repairs, no overheating.',
  specs = '{"Storage":"2TB SSD","Edition":"Digital","Controllers":"2 DualSense"}'::jsonb,
  local_pickup_available = true, shipping_available = false
where source = 'facebook_marketplace'
  and (title ilike '%ps5 pro%' or external_listing_url like '%1554648019825723%');

-- 3) Apple AirPods Max USB-C Midnight -- $175 -- Used-good
update public.products set
  title = 'Apple AirPods Max USB-C Midnight',
  brand = 'Apple', model = 'AirPods Max (USB-C)', category = 'Audio',
  condition = 'Good', color = 'Midnight',
  price_cents = 17500, status = 'available', is_published = false,
  availability_verified = true, source = 'facebook_marketplace',
  original_listing_date = date '2026-12-16',
  external_listing_url = 'https://www.facebook.com/marketplace/item/991290807158287/',
  summary = 'USB-C charging version, Midnight, with Smart Case. ANC and Spatial Audio.',
  description = 'Apple AirPods Max – USB-C – Midnight. USB-C charging version with Active Noise Cancellation, Transparency Mode and Spatial Audio. Includes Smart Case. Welcome to inspect and test before purchasing.'
    || E'\nAustin-area pickup; exact location shared once arranged. Cash only, price firm. No trades, offers or holds. First come, first served.',
  highlights = array['USB-C charging','Active Noise Cancellation','Transparency Mode','Spatial Audio','Smart Case included'],
  included = array['AirPods Max','Smart Case'],
  specs = '{"Charging":"USB-C","Color":"Midnight"}'::jsonb,
  local_pickup_available = true, shipping_available = false
where source = 'facebook_marketplace'
  and (title ilike '%airpods max%' or external_listing_url like '%991290807158287%');

-- 4) Star Fox Nintendo Switch 2 -- $40 -- Used-like new
update public.products set
  title = 'Star Fox Nintendo Switch 2',
  brand = 'Nintendo', model = 'Star Fox (Switch 2)', category = 'Gaming',
  condition = 'Like New',
  price_cents = 4000, status = 'available', is_published = false,
  availability_verified = true, source = 'facebook_marketplace',
  original_listing_date = date '2026-12-12',
  external_listing_url = 'https://www.facebook.com/marketplace/item/1709722177615246/',
  summary = 'Star Fox for Nintendo Switch 2, like-new condition.',
  description = 'Star Fox – Nintendo Switch 2. Like-new condition. Inspect before purchasing.'
    || E'\nAustin-area pickup; exact location shared once arranged. Cash only, price firm. No trades, offers or holds. First come, first served.',
  highlights = array['Nintendo Switch 2','Like-new condition'],
  specs = '{"Platform":"Nintendo Switch 2"}'::jsonb,
  local_pickup_available = true, shipping_available = false
where source = 'facebook_marketplace'
  and (title ilike '%star fox%' or external_listing_url like '%1709722177615246%');

-- 5) Meta Ray-Ban Display Smart Glasses Black -- $399 -- Used-good
--    Defect disclosed: normal cosmetic wear; neutral band lost, not included.
update public.products set
  title = 'Meta Ray-Ban Display Smart Glasses Black',
  brand = 'Meta', model = 'Ray-Ban Display', category = 'VR',
  condition = 'Good', color = 'Black',
  price_cents = 39900, status = 'available', is_published = false,
  availability_verified = true, source = 'facebook_marketplace',
  original_listing_date = date '2026-12-03',
  external_listing_url = 'https://www.facebook.com/marketplace/item/970485915931054/',
  summary = 'Black Ray-Ban Meta Display glasses with case. Neutral band lost — not included.',
  description = 'Ray-Ban Meta Display Glasses – Black. Normal cosmetic wear, as shown in the pictures. Glasses with case only — the neutral band was lost and is NOT included. Inspect and test before purchasing.'
    || E'\nAustin-area pickup; exact location shared once arranged. Cash only, price firm. No trades, offers or holds. First come, first served.',
  defects = 'Normal cosmetic wear. Neutral band lost — glasses and case only, band not included.',
  highlights = array['Ray-Ban Meta Display','Case included','Neutral band NOT included (lost)'],
  included = array['Glasses','Case'],
  specs = '{"Color":"Black","Included":"Glasses and case only"}'::jsonb,
  local_pickup_available = true, shipping_available = false
where source = 'facebook_marketplace'
  and (title ilike '%ray-ban display%' or title ilike '%ray ban display%'
       or external_listing_url like '%970485915931054%');

-- 6) Xebec Tri-Screen -- $99 -- Used-good
update public.products set
  title = 'Xebec Tri-Screen',
  brand = 'Xebec', model = 'Tri-Screen', category = 'Computers',
  condition = 'Good',
  price_cents = 9900, status = 'available', is_published = false,
  availability_verified = true, source = 'facebook_marketplace',
  original_listing_date = date '2026-10-11',
  external_listing_url = 'https://www.facebook.com/marketplace/item/28901225806199971/',
  summary = 'Tri-screen portable monitor; everything works as it should.',
  description = 'Xebec Tri-Screen portable monitor. Everything works as it should. Inspect and test before purchasing.'
    || E'\nAustin-area pickup; exact location shared once arranged. Cash only, price firm. No trades, offers or holds. First come, first served.',
  highlights = array['Portable tri-screen monitor','Fully working'],
  specs = '{"Type":"Portable tri-screen monitor"}'::jsonb,
  local_pickup_available = true, shipping_available = false
where source = 'facebook_marketplace'
  and (title ilike '%xebec%' or external_listing_url like '%28901225806199971%');

-- Marketplace tracking rows (metrics retrieved 2026-12-17, past 7 days;
-- 14-day clicks noted where they differ). Upsert on the existing
-- unique (product_id, channel, status): reruns update, never duplicate.
insert into public.listings
  (product_id, channel, external_id, url, list_price_cents, status,
   listed_date, views, saves, inquiries, promo_until, notes)
select p.id, 'Facebook Marketplace', v.external_id,
       'https://www.facebook.com/marketplace/item/' || v.external_id || '/',
       v.price_cents,
       'active', v.listed_date, v.views, v.saves, 0, v.promo_until, v.notes
from (values
  ('3545436025615798', 75000, date '2026-12-17', 0, 0, date '2026-12-20',
   'FB metrics 2026-12-17: 0 clicks/views, 0 saves (7d and 14d). 10 photos. Promotion until 2026-12-20.'),
  ('1554648019825723', 90000, date '2026-12-17', 6, 0, date '2026-12-20',
   'FB metrics 2026-12-17: 6 clicks, 0 saves (7d). 5 photos + 1 video. Promotion until 2026-12-20.'),
  ('991290807158287', 17500, date '2026-12-16', 12, 1, null::date,
   'FB metrics 2026-12-17: 12 clicks, 1 save (7d). 4 photos.'),
  ('1709722177615246', 4000, date '2026-12-12', 31, 2, null::date,
   'FB metrics 2026-12-17: 31 clicks, 2 saves (7d). 2 photos.'),
  ('970485915931054', 39900, date '2026-12-03', 28, 1, null::date,
   'FB metrics 2026-12-17: 28 clicks, 1 save (7d); 40 clicks (14d). 8 photos.'),
  ('28901225806199971', 9900, date '2026-10-11', 0, 0, null::date,
   'FB metrics 2026-12-17: 0 clicks, 0 saves (7d); 2 clicks (14d). 4 photos.')
) as v(external_id, price_cents, listed_date, views, saves, promo_until, notes)
join public.products p
  on p.source = 'facebook_marketplace'
 and p.external_listing_url =
     'https://www.facebook.com/marketplace/item/' || v.external_id || '/'
on conflict (product_id, channel, status) do update set
  external_id = excluded.external_id,
  url = excluded.url,
  list_price_cents = excluded.list_price_cents,
  listed_date = excluded.listed_date,
  views = excluded.views,
  saves = excluded.saves,
  promo_until = excluded.promo_until,
  notes = excluded.notes;

commit;
