# Supabase — Digital Den OS

> **Status update (2026-12-17, clean rebuild):** owner approved rebuilding
> the EMPTY dev database. Migration sequence: `001_init` (applied, 88
> statements) -> `002_reconcile_live_schema` (**documented no-op**; the
> original reconciliation attempt failed and rolled back, never recorded)
> -> `003_clean_rebuild` (single transaction, aborts if any app table has
> rows, drops only app-owned public objects, recreates one authoritative
> column per attribute, integer `*_cents` money, RLS from the start, anon
> denied base tables, private buckets). App code + `lib/database.types.ts`
> match 003. Validated on PGlite (fresh + legacy replica, 29 checks).
> Sections below describing the earlier adaptation are historical where
> they conflict with this note (e.g. `products.price`/`product_images.url`
> are gone; use `price_cents` / `product_images.storage_path`).


**Status (2026-12-17): existing project restored and adapted.**
Org "digitaldenaustin's Org" (Free) → project `dgtechworld-db`, us-east-2,
restored from paused with owner approval. Inspection found 5 pre-existing
tables (`products`, `product_images`, `sell_submissions`, `profiles`,
`pickup_requests`), all empty, RLS on, 0 auth users, one public
`product-images` bucket. The migration in `migrations/202612170001_init.sql`
adapts that schema non-destructively instead of replacing it; the
pre-existing schema is recorded in `backup_existing_schema_20261217.sql`
(reconstruction from inspection, not pg_dump). Rollback: `ROLLBACK.md`.

## Data isolation plan (important)
- **`dgtechworld-db` is the PREVIEW / DEV database.** It is wired only to the
  Vercel **Preview** environment so the owner can test on his phone.
- **Production must use a SEPARATE Supabase project** created before any
  production deployment. Separate env vars pointing at the same project are
  NOT isolation: test records, policy experiments and preview traffic must
  never share a database with live customers. Apply the same migration file
  to the production project, allowlist the owner, then set Production-scope
  env vars.
- TEST records (`is_test = true`, labeled TEST) can never publish (DB CHECK
  + `public_products` filter + app guard) and are removed after validation
  with the cleanup SQL at the end of `tests/rls_test.sql`.
- Unverified inventory stays unpublished (`is_published = false`).

## Schema conventions
- Existing columns are authoritative; no duplicates. **All money is integer
  cents**: `products.price` (0 = "contact for price"), `compare_at_price`,
  `sell_submissions.asking_price`, and every new `*_cents` column. The app UI
  uses dollars and converts in `lib/store.ts` only.
- `product_images.url` = storage path in the **private** `product-images`
  bucket (or an external URL). Draft/unpublished/TEST photos are never
  publicly readable; published images are served via 1-hour signed URLs
  generated server-side (`lib/supabase/images.ts`). Anon storage RLS allows
  signing only published non-test available/pending product images
  (`public.is_published_image`).
- Public storefront reads only `public.public_products` (published,
  non-test, available/pending; no costs/IMEI/supplier/private notes). Base
  tables deny anon; admin = `admin_allowlist` email via `public.is_admin()`.
  `profiles.role` grants nothing.
- Sell/pickup forms: anon insert-only, status forced `new`, length caps.
  Public registration is disabled in the dashboard (no customer accounts).

## Apply / operate
1. SQL Editor (dgtechworld-db): paste `migrations/202612170001_init.sql`, Run.
   (Repeatable/idempotent. Later: `supabase link` + migration tracking.)
2. Authentication: disable public signups; create the owner user; then
   `insert into public.admin_allowlist(email) values ('<owner email>');`
3. Run `tests/rls_test.sql` section by section; verify every expectation.
4. Vercel **Preview** env: `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never expose the service-role key;
   the app does not need it. `ADMIN_DEV_PASSCODE` is local-dev only and is
   ignored in production / when Supabase is configured.

## Backups (honest free-plan limits)
Free plan: no guaranteed daily backups / PITR is paid. Export regularly:
`supabase db dump --data-only > backup.sql` or `pg_dump "$DATABASE_URL"`,
store off-platform, test restores on the dev project. Helper:
`scripts/export-backup.sh`.

<!-- migration trigger 2026-12-17: apply 202612170001_init to dgtechworld-db preview -->
