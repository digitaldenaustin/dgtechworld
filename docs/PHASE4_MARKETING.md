# Phase 4 — Marketing, acquisition, local growth (prep + tools)
Updated 2026-12-17. Dev only. No ads activated, messages sent, profiles
created, paid services, external listings, or production without approval.

## Local SEO (implemented)
- Curated landing pages `/used-electronics/[slug]` (iPhones, PS5/gaming,
  MacBooks, cameras/drones, sell, Round Rock) — unique real content, FAQ +
  WebPage/ItemList JSON-LD, canonical/OG, live verified inventory only,
  honest empty states. No per-city duplicate/spam pages.
- Sitemap includes landing + product pages; robots disallows /admin only.
- Product metadata/JSON-LD already present (price, availability, areaServed).

## Google Search Console (prep, owner action)
1. Verify domain property for dgtechworld.com (DNS TXT at registrar, or set
   `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Vercel for meta verification —
   code already supports it).
2. Submit `https://www.dgtechworld.com/sitemap.xml` after production launch.
3. Monitor coverage/Core Web Vitals; fix indexing errors before scaling pages.

## Google Business Profile (eligibility — do not create without approval)
- GBP requires a real business presence customers can visit OR a service-area
  business that travels to customers, with a verifiable address (can be hidden
  for service-area businesses) and compliance with Google guidelines.
- Digital Den Austin is pickup-by-arrangement with private exact location:
  likely service-area setup, address hidden, service area = Austin + 60mi
  communities. Risks: verification may require video/mail proof; using a
  home address publicly is a privacy decision for the owner.
- Prerequisites before creating: work-authorization + Texas sales-tax/permit
  compliance verified, consistent name/phone/website, categories
  (Electronics store / Used goods store — confirm current options), hours by
  appointment only if accurate. Never invent a storefront.

## Campaigns (prepared in /admin/marketing, not activated)
- Plan/track FB, IG, OfferUp, Google, Organic: budget, impressions, clicks,
  inquiries, conversions, CPA, ROI. Budget simulator $50–$200 with editable
  assumptions; break-even sales shown; no guaranteed results.
- Proposed test (unauthorized): $35 Meta, $5/day × 7, EN/ES, 60mi radius,
  browser billing to avoid Apple fee. Requires verified inventory + approval.

## Phase 5 sourcing integrations (research, 2026-12-17)
- Facebook Marketplace has **no public API/webhook** for consumer listings;
  Meta Commerce APIs cover catalog selling, not searching/watching listings.
  Any monitor therefore polls/scrapes — account/policy risk varies by vendor.
- Marketplace Monitor: alert app (app/email), tiered polling; no verified
  public developer API/webhook/export found. Integration = manual/human
  review of alerts into the deal evaluator. Do not share FB credentials.
- Flipify: iOS/Android/web alerts across FB/Craigslist/OfferUp/eBay etc.,
  eBay sold-price deal ratings; one review mentions developer API access —
  unverified: confirm official docs, auth, rate limits, ToS, and data
  retention with vendor before any connection. Optional auto-messaging
  requires FB session — **do not use** (policy/account risk, owner rule).
- Authorized alternatives: eBay Browse API (official, app token), Meta
  Marketing API for own ads (after approval), OfferUp/Google official
  channels only. Scrapers (e.g. Apify actors) are not authorized integrations
  for this business and are not to be used to bypass platform restrictions.
- Recommended Phase 5: eBay Browse API price checks (official), saved-search
  alerts in native apps, human-in-the-loop import into deal evaluator;
  vendor API only if Flipify provides documented, ToS-compliant access.
Sources: carsnipe.com/blog/facebook-marketplace-monitoring-tools,
spottableapp.com/compare, outpostalerts.com/blog/flipify-review (accessed
2026-12-17; vendor claims unverified).
