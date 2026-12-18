# Rollback — Digital Den OS Supabase

> **2026-12-17 clean rebuild (003):** owner approved rebuilding the EMPTY
> dev database. `202612170003_clean_rebuild.sql` drops only app-owned public
> objects (guard aborts if any table has rows) and recreates the clean
> schema; 002 is a documented no-op (original attempt failed/rolled back,
> never recorded). Rolling back 003 = restoring the legacy schema recorded
> at the top of `backup_existing_schema_20261217.sql` — including its
> dangerous `products_public_select` policy. **Do not restore those
> policies.** If 003 must be undone, keep its RLS/policy set and view, and
> treat the clean schema as the new baseline. Production gets its own
> separate Supabase project; never point production at dgtechworld-db.


> **2026-12-17 reconciliation:** live schema did not match migration 001
> (richer pre-existing schema; dangerous `products_public_select` /
> `product_images_public_select` / `with_check=true` policies survived).
> `202612170002_reconcile_live_schema.sql` fixes this. Rolling back 002
> means restoring those dangerous policies — **do not**. If 002 must be
> undone, keep its policy set and public view, and only drop the columns it
> added (is_published, is_test, short_title, highlights, notes,
> private_notes, expected/minimum_price_cents, repair/transport/advertising
> _cost_cents, purchase_date/source, listing/sold_date, activation_lock,
> box_included; customers.consent/interests/status; sales.product_title/
> customer_name/packaging/other/net_profit_cents; purchases.product_id/
> product_title/source; expenses.vendor/product_id; listings.list_price_
> cents/listed_date; ad_spend.messages/qualified_inquiries/sales_attributed/
> revenue_attributed_cents) after confirming no data needs them. Actual live
> schema record: bottom of `backup_existing_schema_20261217.sql`.

Use only if the adapted migration or preview must be undone. All pre-existing
tables were empty at inspection (2026-12-17) and the migration is
non-destructive, so rollback is low-risk. Pre-existing schema record:
`supabase/backup_existing_schema_20261217.sql` (reconstruction, not pg_dump).

## 1. App / hosting (do first — stops all writes)
- Vercel → project `dgtechworld` → Settings → Environment Variables:
  remove `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  from the **Preview** scope (production vars were never set by this work).
  Redeploy the preview or delete the preview deployment.
- GitHub: delete branch `development/digital-den-os` if abandoning the work
  (`main`/production was never touched). Local clone: `git checkout main`.

## 2. Database (Supabase SQL Editor, dgtechworld-db)
Remove only what the migration added; original tables/columns stay:

```sql
-- public view + helpers
drop view if exists public.public_products;
drop function if exists public.is_published_image(text);
drop function if exists public.is_admin();

-- new tables (cascade removes their policies/indexes)
drop table if exists public.ad_spend, public.listings, public.expenses,
  public.sales, public.purchases, public.customers, public.admin_allowlist cascade;

-- added columns on pre-existing tables
alter table public.products
  drop column if exists short_title, drop column if exists storage,
  drop column if exists color, drop column if exists is_published,
  drop column if exists summary, drop column if exists highlights,
  drop column if exists included, drop column if exists notes,
  drop column if exists defects, drop column if exists testing_notes,
  drop column if exists battery_health, drop column if exists carrier_lock,
  drop column if exists activation_lock, drop column if exists accessories,
  drop column if exists box_included, drop column if exists serial_imei_private,
  drop column if exists purchase_date, drop column if exists purchase_cost_cents,
  drop column if exists purchase_source, drop column if exists supplier,
  drop column if exists repair_cost_cents, drop column if exists transport_cost_cents,
  drop column if exists advertising_cost_cents, drop column if exists expected_price_cents,
  drop column if exists minimum_price_cents, drop column if exists private_notes,
  drop column if exists listing_date, drop column if exists sold_date,
  drop column if exists is_test;
alter table public.product_images drop column if exists is_primary;
alter table public.sell_submissions
  drop column if exists carrier, drop column if exists defects,
  drop column if exists included;

-- added constraints/indexes
alter table public.products
  drop constraint if exists products_status_check,
  drop constraint if exists products_money_nonneg,
  drop constraint if exists products_test_never_published;
alter table public.sell_submissions
  drop constraint if exists sell_submissions_status_check,
  drop constraint if exists sell_submissions_money_nonneg;
alter table public.pickup_requests
  drop constraint if exists pickup_requests_status_check;
alter table public.profiles drop constraint if exists profiles_role_check;
drop index if exists products_slug_unique, products_serial_unique,
  products_status_published_idx, product_images_product_idx,
  sell_submissions_status_idx, pickup_requests_status_idx;
```

## 3. Policies / storage
- The migration replaced the original permissive policies (public SELECT on
  products/product_images, "Admins can manage" authenticated ALL, anyone
  INSERT on sell/pickup, profiles own-row; storage public SELECT +
  authenticated write). Exact original expressions were not captured, so
  restoring them verbatim is not possible from the backup record — recreate
  equivalents from `backup_existing_schema_20261217.sql` notes if truly
  needed. **Recommended instead:** keep RLS deny-by-default; the original
  public-SELECT-on-products policy exposed private columns and should not
  come back.
- Storage: `product-images` was made private and `sell-submissions` bucket
  added. To revert: set `product-images` public in the dashboard, drop the
  migration's storage policies, and delete the `sell-submissions` bucket
  (empty it first). Draft photos become publicly readable again if you do —
  only revert if abandoning the project.

## 4. Auth
- Re-enable public signups only if customer accounts become a requirement
  (Authentication → Providers → Email). Remove test/admin users as needed.
