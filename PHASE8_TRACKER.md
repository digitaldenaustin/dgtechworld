# Phase 8 Tracker

Status: preview only — do not deploy to production.
Branch: phase8/premium-preview (separate from production main).
Base: development/digital-den-os, which already contains main homepage/social work and phase8-9/request-device.
Merged: codex/digitalden-buyer-demand (demand dashboard, operations, acquisition, trip, follow-up).
Conflicts resolved in favor of development for HomeSections, ProductCard, DeviceRequestForm, sitemap, and the applied device_request migration.

## Migrations reconciled
- Kept 20261221044536_device_request.sql as applied on development; did not rewrite history.
- Kept codex 20261221044540_inquiry_statuses.sql and 20261221044543_inventory_sale.sql.
- Added 20261221140000_phase8_reconcile.sql as an idempotent follow-up for preview databases.
- Do not apply to production without review/backup.

## Premium preview checklist
- [x] Compact responsive hero so products appear sooner
- [x] Premium product cards (lift, deeper shadow, larger radius)
- [x] Empty category/search request CTA to /request-device
- [x] Sell simplification: optional fields collapsed
- [x] EN/ES parity check plus requestDevice/optionalDetails keys
- [x] Demand dashboard from codex (admin Today demand ranking)
- [x] Verify Vercel preview URL and visual QA
- [ ] Production deploy: NOT authorized in this phase

Preview URL: https://dgtechworld-git-phase8-premium-preview-digitaldenaustin.vercel.app
PR: https://github.com/digitaldenaustin/dgtechworld/pull/4 (into development, not main)

## Requirements matrix (audit fixes)
| Requirement | Status | Evidence |
|---|---|---|
| DB 7 vs 6 param | Fixed in migration | 8-param consent RPC for form + 6-param codex overload; legacy 7-param revoked |
| Migration tables | Fixed | Actual tables device_requests/sell_submissions/pickup_requests/listings; wrong inquiries/inventory removed |
| Netlify preview | Config added; env required | netlify.toml Next plugin; preview must use dev Supabase publishable key only, guard blocks live DB |
| Homepage mobile | Fixed | Search, compact hero, eight photo categories, recent available inventory |
| Photography | Improved | Illustrative studio artwork for navigation and hero. Actual stock uses seller photos. |
| Workflows consent/prefill/phone-or-email | Fixed | Consent checkboxes, request prefill via search/category/maxPrice, phone-or-email validation/policies |
| Preview only | Held | PR into development, no main/production deploy |

## Dec 22 preview handoff
- Database baseline 246f1c4. No schema changes in the storefront and admin pass.
- Admin checks in local Chromium at 375, 390 and 430 px. Synthetic purchase $260, two uploaded images, publish, unpublish, republish, sold $399. One sale, $139 before additional costs. Status changes skip gallery rewrites.
- Local customer checks with simulated storage/database responses. Pickup, question, seller and device request receipts include a reference and direct contact actions. Failed sell and question submissions retried successfully.
- Monthly $4,000 and $6,000 scenarios use adjustable profit, average cost and capital. Copy buttons prepare organic links and captions only.
- Release gates still open. Confirm protected preview targets development, test on physical iPhone including camera and installed web app, verify hosted forms and photo delivery, review imagery against authorized model photos. Do not merge or change production without owner approval.
