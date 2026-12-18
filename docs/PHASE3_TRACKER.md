# Phase 3 tracker (persistent)
Updated 2026-12-17. Dev branch only; no production/spend/external changes.

| Item | Status | Notes |
|---|---|---|
| Hero/category refinements | Done (local) | object-contain hero, brightness filters, EN default+persist |
| Publish guard | Done | publishBlockers: verified+price+photo required |
| P1 mobile entry/checklists/verification queue | Done | existing inventory form + Tools queue/checklists |
| P2 listing generator/tracking | Done | FB/OfferUp/eBay/Swappa/DDA EN-ES, copy/photo export, sold-everywhere; migration 006 pending live apply |
| P3 deal evaluator | Done | local vs eBay, max buy/min sell/ROI/margin |
| Connected workflow | Done | Tools: deal→draft+purchase→checklist/listings/tracking→sale→inventory/listings/profit auto-update |
| P4 SEO/GBP/campaigns/inquiries/referrals | Prep done | docs/PHASE3_PREP.md; GBP/ads blocked on approval+compliance |
| P5 analytics | Done | period profit, capital, category/platform, ad ROI, slow actions |
| E2E/mobile test | Local build+render | live preview + iPhone check by owner/parent browser |
| Blockers | — | migration 006 apply (dev DB), inventory verification by owner, compliance, production approvals |

## Phase 4 (2026-12-17)
| Item | Status | Notes |
|---|---|---|
| Six imports confirmed available | Done (code+migration 008) | availability verified, status available, unpublished until photos/details; unknown cost allowed, flagged financially incomplete, excluded from profit |
| Quick-edit costs + publish (dev) | Done | /admin/marketing top section |
| Photo/FB import mechanism | Done | URL/file import to private product-images bucket, FB ref/views/inquiries preserved |
| Local SEO landing pages | Done | /used-electronics/* curated, JSON-LD FAQ/ItemList, sitemap |
| Marketing command center | Done | /admin/marketing campaigns/performance/CPA/ROI; migration 007 pending live apply |
| Social generator + calendar | Done | canvas PNG post/story, EN/ES captions, weekly calendar |
| Inquiry inbox + wanted matching | Done | sell/pickup submissions, consent workflows prepare-only, referrals/repeat |
| Marketplace diagnostics | Done | low views/high-no-inquiry/inquiry-no-sale, promo compare |
| Budget simulator | Done | $50/100/150/200 editable assumptions, break-even |
| GSC/GBP + Phase 5 research | Prep done | docs/PHASE4_MARKETING.md; no profile/ads/API connection without approval |

## Phase 5 (2026-12-17)
| Item | Status | Notes |
|---|---|---|
| Public photo fix verified | Done | de3e6b2; anon API 33 photos, six products |
| Sourcing command center | Done (local) | /admin/sourcing + nav: saved searches (platform/category/keywords/max price/60mi), manual paste deal import → evaluator max-buy/verdict, watchlist statuses, price comps + median (≥3 for suggested resale) |
| eBay Browse readiness | Prep | env names EBAY_CLIENT_ID/SECRET/ENVIRONMENT only; disabled without owner credentials; no fake data |
| Vendor gates | Prep | Marketplace Monitor/Flipify official-API verification checklist in UI + SOURCING_RESEARCH; no connect/subscribe without approval |
| Migration 010 | Local | saved_searches/sourcing_deals/price_comps admin-only RLS; pending push + dev DB apply |
| Blockers | — | push approval, migration 010 apply, owner eBay dev app, vendor verification, compliance/production approvals |
| Phase 5 intelligence expansion | Done (local) | score/priority, duplicates (url/title/price/seller), sold-vs-asking comps, quick-sale/normal/max-buy/net/ROI, price-drop manual tracking, fraud indicators + category inspection checklists, convert deal→purchased inventory draft, manual-vs-live labels, mobile-responsive admin; migration 011 |
