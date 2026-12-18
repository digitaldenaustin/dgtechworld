-- Owner confirmed 2026-12-17: the six imported Facebook Marketplace
-- listings are actual available inventory. Mark availability verified and
-- status available; keep unpublished until exact-item photos + customer
-- details are verified (publish guard enforces photo/price/status).
-- Purchase costs remain unknown (cost_cents NULL, cost_verified false):
-- flagged financially incomplete in admin, never treated as $0 profit.
-- Idempotent, matches only the six imported rows, creates no duplicates.
update public.products
set availability_verified = true,
    status = 'available',
    is_published = false
where source = 'facebook_marketplace'
  and status = 'pending_verification';
