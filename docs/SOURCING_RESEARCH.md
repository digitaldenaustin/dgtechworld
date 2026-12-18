# Sourcing research — AI purchasing assistant

Goal: spot potentially profitable local deals and recommend prices.
**Hard rules:** official APIs / authorized workflows only. No CAPTCHA
bypass, unauthorized scraping, fake accounts, spam, restriction evasion,
or prohibited bots. Never auto-purchase, auto-message sellers, or publish
ads/listings without explicit owner authorization. Owner does sourcing
decisions, inspection, and payment in person.

## Deal calculator (implemented)
Admin → Inventory → "Deal calculator": purchase price, expected resale,
repairs/accessories/transport/advertising/fees/shipping/other expenses,
target profit → estimated profit, ROI, breakeven, minimum selling price,
max buy price, recommended list price, verdict (strong/ok/thin/pass).
Logic in `lib/calc.ts` (`dealAnalysis`), unit-tested in
`scripts/test-profit.mjs`. Max-buy rule: realistic quick-sale price −
target profit − expected expenses.

## Tools to evaluate (verify current pricing/terms before subscribing)
- **Marketplace Monitor** (historically ~$50/mo — audit value before
  renewing; do not cancel/renew without approval): saved-search alerts for
  Facebook Marketplace. Check: official/authorized data access, alert
  latency, Austin 60-mile filtering, duplicate/noise rate, export/API.
  Success metric: profitable deals found per month vs subscription cost.
- **Facebook Marketplace / OfferUp / Craigslist saved searches + alerts**
  (free, manual): owner-approved search terms per category with max-buy
  thresholds from the calculator.
- **eBay sold listings** (official site/API where permitted): completed-sale
  price evidence for expected resale; account for ~13.6% + $0.40 fees,
  shipping, and tax basis when comparing local vs eBay exit.
- **Swappa / Back Market pricing pages** (public reference): retail ceiling
  sanity check; local cash price should sit below shipped/refurb prices.
- **Price-history spreadsheets in admin**: record completed local sales
  (already in Sales) to build Austin-specific resale ranges per model.

## Proposed workflow (human-in-the-loop)
1. Alert/search surfaces a candidate → owner pastes title/price/photos.
2. Calculator scores it (profit, ROI, max buy) against completed-sale comps.
3. Owner decides, messages seller personally, inspects/tests, pays cash.
4. Add Product from phone (photos, cost, condition) → generate listing →
   publish when verified. Aging alerts drive price/channel reviews.
5. Record sale → actual net profit feeds future max-buy thresholds.

## Open questions for owner
- Keep, downgrade, or cancel Marketplace Monitor after value audit?
- Which categories get priority alerts (phones/gaming/MacBooks/cameras)?
- Minimum profit/ROI thresholds per category for "strong deal" alerts?

## Phase 5 implemented (2026-12-17)
`/admin/sourcing`: saved searches, manual alert/deal paste import (never
fetches URLs), deal evaluator (max buy/verdict; resale from owner or
≥3-comp median, never invented), watchlist statuses, price-comp records
(source/date/price, median). Migration 010 admin-only RLS.
eBay Browse API: readiness only — owner sets EBAY_CLIENT_ID /
EBAY_CLIENT_SECRET / EBAY_ENVIRONMENT server-side; disabled otherwise.
Marketplace Monitor / Flipify: verification gates in UI; connect only
after official-API/ToS verification + explicit owner approval.
