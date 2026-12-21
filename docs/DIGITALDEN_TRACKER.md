# DigitalDen development tracker

Base development/digital-den-os at 6ac5f1c. This branch is isolated. No production release, external outreach or billing changes approved.

## Built locally

- Products ahead of category art, compact mobile header and two-column cards. Preserve illustrative labels.
- Request a device on home and inventory, EN/ES. Search and budget prefill. No reservations, deposits or automated email.
- Migration 014 adds a write-only RPC using the existing device_requests table. Direct anonymous reads are forbidden. Repeat identical requests within 24 hours are suppressed. Limit five submissions per address per hour and 100 website submissions overall per hour. No email ownership verification. Review abuse controls before public launch.
- Today shows open requests, an admin review link and a round-trip profitability estimate. Travel defaults are hypothetical. Review model variants manually. Marketing displays budget and contact with consent and can close requests.
- Sell intake includes optional ZIP and availability in details. Restore missing pricing and device details in the inquiry summary.
- Apex metadata, sitemap and OG links. Production builds no longer show demo inventory on catalog failure.

## Verification and release

- Run npm ci, npm test and npm run build. Local checks used Node 24, isolated PGlite with migration 007 and stub admin function, and Chromium with synthetic data through a local transport substitute.
- Before deployment confirm the target branch and environment. Do not merge into an auto-deploying branch for review. Use an isolated database with no live notification hooks.
- Apply 014 only to an approved test project. Check anon and non-admin read/write denial, admin request visibility and closure across reload, failed submission and retry, EN/ES and real iPhone form/photo usability. Keep secrets and test data out of git.
- Roll back UI before disabling the RPC. Revoke execute on public.request_device(text,integer,text,text,text,boolean) from anon and authenticated. Preserve existing request records.

## Remaining work

- Validate actual hosted auth and production integration separately. Monitor quota suppression and catalog errors. Add contact withdrawal and retention process.
- Reconcile real purchase costs, linked expenses and unverified transactions before introducing profit targets. Compare sourcing routes using actual mileage and completed sales.
- Review acquisition attribution, seller-to-purchase workflow, appointment confirmation and buyer follow-up. Leave customer messages, social publishing and price changes under owner control.
- Public repository review covered current source with basic secret patterns only. No historical or hosted secret audit. Check deployment mappings, backups and bot credential rotation privately.

## Second development batch

- Work on codex/digitalden-buyer-demand only. Keep main, deployment branches, hosted databases and live accounts unchanged. No paid services, external messaging, publishing, price changes or automated purchases. Use direct inventory only. No consignment or third-party sellers. Keep credentials and personal details out of git.
- Dashboard tracks $4,000 and $6,000 monthly operating profit goals. Standalone sales require positive cost. Linked sales require verified acquisition cost and adequate recorded basis. Zero cost is accepted for a verified linked product. Incomplete records make net results partial. Costs in a sale must not be entered again as overhead. Manual reconciliation remains necessary.
- Austin calendar dates for new admin entries. No historical date changes. Today groups consented requests by model, compares saved leads and flags possible inventory matches for manual review.
- Buyer and seller drafts and channel counts in Marketing. Tagged links track the latest recognized source in the current tab only. Attribution is a hint, not a verified conversion. No automated contact or publishing.
- Migration 015 preserves the repository's previous inquiry states and adds confirmation and no-show options. Check live constraint names and distinct values in development before applying. Status changes require a saved record before the inbox updates.
- Migration 016 records a single-unit sale, marks the product sold and closes internal listing rows together. External listings must be closed manually. Standalone history entry remains separate. Duplicate sales, multiple units, stale costs and conflicting listings require manual review.
- Isolated testing includes npm test, npm run build, and scripts/test-inventory-sale.mjs with @electric-sql/pglite supplied separately. Test role stubs are not a substitute for deployed Supabase policies. No real customer data.
- Before release test 014–016 in order against a separate approved test database, check migrations against deployed schema, test anonymous/non-admin/admin roles and confirm real mobile interactions. Roll back application first, preserve sale records and status values. Avoid reverting status constraints while newer statuses exist.
- Outstanding: reconcile historical costs, measure route profitability from actual trips, verify real acquisition conversions and production backup recovery. No public release authorized.

## Development integration verification

- Applied the approved 014, 015 and 016 changes only to dgtechworld-db. Supabase assigned versions 20261221044536, 20261221044540 and 20261221044543 respectively. Files renamed to match those versions. Do not reapply them to this database.
- Hosted rollback-only SQL tests passed for request deduplication, consent, anonymous and simulated authenticated access, simulated admin sale with $145 generated profit, duplicate sale rejection, listing closure and both inquiry status flows. Six original products remained. No test request, product, inquiry or allowlist row remained.
- Local Chromium verified Dashboard, Today and Marketing at 375/390/430/1280, status persistence, editable acquisition options, blank-title sale rejection and purchase → reload → sale → monthly profit. Synthetic records only. A hosted auth session and physical iPhone test remain distinct checks.
- Quick purchases and deal conversions now use the returned product ID when saving a purchase. If the second save fails, reconcile the existing draft before retrying. Quick sale requires one exact title and confirmation.
- Preview builds on Netlify and Vercel require the development Supabase URL and a publishable key. No change to production variables. Never expose secrets or use the production database for preview tests. Verify the branch deployment and sign-in separately.
