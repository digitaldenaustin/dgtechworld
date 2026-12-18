# Phase 6 — automation + production readiness (2026-12-17)

Dev branch only. No production deployment, spending, external publishing,
customer messaging, purchases, or scraping. Rule-based assistance is labeled
as such; it is **not AI**. Optional AI (`AI_PROVIDER`/`AI_API_KEY` server env)
is disabled by default and requires owner approval (spending) + credentials
entered server-side. No simulated AI results.

## What shipped
- `/admin/today`: daily command center (best deals, testing/photos, ready to
  list, price review advisory, inquiries, today sales/profit, capital tied,
  recommended actions), mobile quick capture (paste listing text/shared URL →
  rule-based extraction → evaluator/max-buy; screenshot evidence with manual
  field confirmation, no OCR bundled; quick purchase/sale), inventory
  intelligence (missing info, duplicates, generated title/specs/description +
  EN/ES listings from existing facts), in-app notifications + preferences
  (migration 012, admin RLS, nothing sent externally).
- Provenance labels everywhere: estimated (rule-based) / manual / verified /
  live (official API). Resale only from recorded comps (sold preferred, ≥3)
  or owner entry — never invented. Prices never auto-change.
- Marketplace Monitor: no verified official API → manual alert import only.
  Connect only after gates in Sourcing pass + owner approval. No credential
  sharing, scraping, CAPTCHA bypass, auto-messaging, or auto-purchase.
- E2E lifecycle test (`runLifecycleTest` in `lib/phase6.ts`, run by
  `npm test`): discovery → evaluation → purchase → inventory → testing →
  photographs → listing → inquiry → sale → financial reporting, plus
  duplicate prevention and failed-sync recovery (same-id retry, no dupes).
  Isolated TEST records only (`is_test` flag; DB CHECK + publish guard block
  publishing). Live-run cleanup: delete rows where `is_test = true` across
  products/sales/purchases/expenses and any `test/` storage objects, then
  verify counts return to pre-test values.

## Security / auth review
- Admin: Supabase Auth + `admin_allowlist` (`is_admin()`), public signups off,
  exact redirect URLs (no wildcard), token-hash email templates, custom SMTP.
- RLS: anon reads only `public_products` (published, non-test, available/
  pending) and may sign only published product images
  (`is_published_image`); private buckets stay private; signed URLs 1h,
  served direct (optimizer bypass prevents cached private photos).
  Sell/pickup anon insert-only with honeypot/cooldown/path restrictions.
- All Phase 4–6 tables (campaigns, device_requests, saved_searches,
  sourcing_deals, price_comps, notification_prefs): admin-only RLS.
- No service-role key in frontend/Vercel; publishable key only, Preview env.
- Before production: rotate any exposed secrets, re-verify RLS with anon /
  non-admin / admin sessions, confirm allowlist contains only owner.

## Backup & recovery
- See `docs/BACKUP_RECOVERY.md`. Supabase Free: no automated backups, project
  may pause — export schema + data (pg_dump / dashboard export) before any
  production migration; keep migration history as source of truth.
- Recovery: restore DB from dump into a new project, re-apply migrations in
  order, re-set env vars + auth URLs, re-verify RLS/image signing, redeploy
  previous known-good commit (Vercel rollback) if app-side.

## Environment separation
- Dev: `dgtechworld-db` (ref bxjrsaeklxcxgetyyfdc) + Vercel Preview env only.
- Production requires a **separate** Supabase project, Production env vars,
  separate auth Site URL/redirects, and explicit owner approval. Never point
  production at the dev DB. Env names only in docs/chat — never values.

## Performance / SEO / accessibility / links
- Storefront pages force-dynamic (fresh signed URLs); hero/category WebP;
  gallery lazy secondary images, object-contain, counter, keyboard/swipe.
- SEO: per-page metadata, canonical/OG, JSON-LD, sitemap, robots, curated
  `/used-electronics/*` landing pages (no city spam). Search Console
  verification meta only when owner sets env (docs/SEARCH_CONSOLE.md).
- Accessibility: WCAG AA contrast (Phase 2.1), 44px tap targets, 16px
  inputs, aria labels on gallery/admin controls, EN default + ES toggle.
- Link check: `node scripts/check-links.mjs [baseUrl]` (default preview URL)
  reports HTTP status for key routes; run before production.

## Production deployment checklist (owner approval required)
1. Compliance verified (work authorization, Texas sales tax/permits).
2. Separate production Supabase project; migrations applied fresh; RLS tests.
3. Vercel Pro (commercial use) or approved alternative; Production env vars.
4. Auth Site URL/redirects = production domain, exact URLs only.
5. Domain/DNS confirmed; HTTPS/HSTS; www canonical.
6. Real inventory verified (costs, photos, availability); test records purged.
7. `npm test` + build pass; link check clean; mobile (iPhone) check done.
8. Backup taken; rollback plan rehearsed (below).
9. Explicit owner approval to merge/deploy. No ads/GBP without separate approval.

## Rollback plan
- App: Vercel → previous deployment → Promote (instant), or revert commit on
  `main` and redeploy. Keep last known-good commit noted before deploy.
- DB: migrations are additive/idempotent where possible; restore from
  pre-deploy dump if a migration corrupts data. Never edit applied migration
  history. Feature-disable via env (e.g. unset optional integrations).

## Recurring costs (verify current pricing before committing)
- Current: $0 added (Vercel Hobby dev preview, Supabase Free dev DB).
- Production likely requires: Vercel Pro (~$20/mo, commercial use),
  Supabase Pro (~$25/mo, backups/no pause) — both need owner approval.
- Optional, unauthorized: Meta ads budget, OfferUp Promote, Marketplace
  Monitor (~$50/mo historical), AI API usage. None enabled.
