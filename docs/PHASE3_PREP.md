# Phase 3 preparation — inventory, publishing, acquisition, marketplaces

Status 2026-12-17: preparation only. No production deployment, paid
subscriptions, external listing changes, messages, or ad spending without
explicit owner approval. Compliance gates (work authorization, Texas
sales tax/permits) verified before commercial expansion.

## Inventory verification workflow
1. Imported items stay `pending_verification`, unpublished, cost NULL.
2. Owner confirms per item: physically in hand, condition/testing,
   accessories, exact-item photos, purchase cost, asking price.
3. Set `availability_verified` + `cost_verified`, status `available`.
4. Only then publish (guard below). Unverified items are excluded from
   confirmed capital/expected-profit totals.

## Publishing guard (implemented)
`publishBlockers()` in lib/store.ts blocks publishing when: test item,
pending verification, availability/cost unverified, status not
available/pending, no selling price, or no exact-item photo. Enforced in
admin Publish action and in `productToRow` (DB write), so no UI path can
publish unverified inventory. Marketing/category imagery is illustrative
only; listings always use photos of the individual device.

## Customer acquisition (drafts, $0 until approved)
- Shareable product links + OG tags + UTM per channel (see
  MARKETING_CAMPAIGNS.md templates EN/ES).
- Sell-side funnel: /sell form (photos, honeypot, cooldown) → owner
  review → cash offer after inspection.
- Inquiry/pickup form on product pages → pickup_requests (admin review,
  no auto-replies).
- Budget options prepared ($0/$50/$100) — spend requires approval,
  verified inventory, and compliance check first.
- Measure: qualified inquiries → completed sales → cost per sale.

## Marketplace integration (manual-first, official routes only)
- Facebook Marketplace / OfferUp / eBay: copy generated EN/ES listing
  text from admin; owner posts/edits/messages manually. No bots,
  scraping, CAPTCHA bypass, or restriction evasion.
- Record external listing URL + original listing date in admin; aging
  alerts at 3/7/14/21/30 days; price changes owner-approved only.
- When sold anywhere: mark sold in admin → unpublished everywhere on
  site, net profit recorded; owner removes external listings.
- Future: official APIs/catalog feeds only, after account audit and
  owner approval (Meta catalog, WhatsApp, Google Business Profile).

## Launch checklist (blocked on approvals)
Verified inventory + photos · production Supabase project + env/auth ·
commercial hosting decision · compliance verification · Search
Console/analytics approval · registrar/DNS confirmation.

## Implemented tools (2026-12-17, /admin/tools)
Deal evaluator local-vs-eBay, per-platform EN/ES listing generator with
copy + photo export, platform tracking (URL/views/inquiries/promo/age,
sold-everywhere), category testing checklists, verification queue with
publish blockers, analytics (period profit, capital tied, category/
platform net, ad cost per inquiry/sale, slow-inventory actions),
consented follow-ups and referral counts. Migration
202612170006_phase3_listings.sql adds tracking columns — apply to dev DB
before live sync of those fields (UI saves locally until then).

## Marketplace Monitor / Flipify — official options only
No public official API was verified for either at prep time; do NOT use
scraping, credential sharing, or automation against platform ToS.
Options: (1) owner manually reviews alerts and pastes candidates into
the deal evaluator; (2) ask vendor for documented API/webhook + ToS
compliance in writing; (3) official Meta/eBay APIs for own listings.
No auto-buying or auto-messaging in any option.

## Local SEO / Google Business Profile
Site: local-business JSON-LD, service-area copy, sitemap/robots (done).
GBP eligibility: service-area business without storefront can list with
hidden address IF it meets Google guidelines and owner verifies; do not
create until compliance + owner approval. Prepare: categories
(Electronics store / Cell phone store), service area 60mi list, hours by
appointment, real photos only, no fake reviews.

## FB/IG campaign prep
Drafts in MARKETING_CAMPAIGNS.md; launch only with verified inventory,
compliance, budget approval, browser billing (avoid Apple fee).
Track spend/inquiries/sales in admin Ads + Tools analytics.
