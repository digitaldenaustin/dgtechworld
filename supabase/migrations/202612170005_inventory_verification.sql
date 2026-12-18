-- Inventory verification: imported listings stay pending_verification until
-- owner confirms physical availability + purchase cost. Idempotent.
-- NOTE: numbered 005 because 202612170004_phase2.sql already exists.
begin;

-- Status: add draft + pending_verification (replace check constraint).
alter table public.products drop constraint if exists products_status_check;
alter table public.products add constraint products_status_check
  check (status in ('draft','pending_verification','available','pending',
                    'sold','reserved','testing','repair','parts_only',
                    'not_listed','archived'));

alter table public.products
  add column if not exists source text
    check (source is null or source in ('facebook_marketplace','offerup',
      'ebay','direct_purchase','website','other')),
  add column if not exists original_listing_date date,
  add column if not exists purchase_date date,
  add column if not exists external_listing_url text,
  add column if not exists cost_verified boolean not null default false,
  add column if not exists availability_verified boolean not null default false;

-- Six recovered Facebook Marketplace imports -> pending_verification.
-- Match by title pattern (slug-agnostic); private_notes preserved (untouched).
update public.products set status='pending_verification',
  source='facebook_marketplace', original_listing_date=date '2026-12-17',
  cost_verified=false, availability_verified=false, is_published=false
 where title ilike '%z fold7%' or title ilike '%ps5 pro%';
update public.products set status='pending_verification',
  source='facebook_marketplace', original_listing_date=date '2026-12-16',
  cost_verified=false, availability_verified=false, is_published=false
 where title ilike '%airpods max%';
update public.products set status='pending_verification',
  source='facebook_marketplace', original_listing_date=date '2026-12-12',
  cost_verified=false, availability_verified=false, is_published=false
 where title ilike '%star fox%';
update public.products set status='pending_verification',
  source='facebook_marketplace', original_listing_date=date '2026-12-03',
  cost_verified=false, availability_verified=false, is_published=false
 where title ilike '%ray-ban display%' or title ilike '%ray ban display%';
update public.products set status='pending_verification',
  source='facebook_marketplace', original_listing_date=date '2026-10-11',
  cost_verified=false, availability_verified=false, is_published=false
 where title ilike '%xebec%';

commit;
