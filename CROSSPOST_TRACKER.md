# Cross-posting setup — preview only
Branch: preview/cross-posting (from development/digital-den-os). No production deploy/spend. Craigslist excluded (owner, 2026-12-25).
Flow: website publish -> DB trigger + admin queue -> Approve All -> post each channel (browser-assisted; no official APIs for Marketplace/OfferUp/Nextdoor/groups) -> paste link / mark posted -> price edit = update_price tasks, sold = mark_sold, unpublish = remove. Failed tasks retry.
Channels: FB Marketplace, OfferUp, Nextdoor, FB groups, FB Page post, IG post, FB Reel, IG Reel, TikTok.
Captions EN/ES from title/price/condition/specs/photos; cash/firm/no trades/no holds, Austin pickup, inspect/test, phone, product URL; unlocked lines verbatim.
Files: lib/crosspost.ts, app/admin/(os)/distribution/page.tsx, components/AdminShell.tsx (nav), supabase/migrations/20261225190000_crosspost_distribution.sql, scripts/test-crosspost.mjs.
Dev DB: apply migration to dgtechworld-db only, test publish/price/sold with synthetic product, cleanup. Production: owner approval + Codex audit first.
Limitations: posting itself is not automated (platform rules/no APIs); Reel/TikTok need a video made from exact photos before posting; group rules vary per group.
Phone PWA: Cross-post bottom-nav tab (Sales in More), manifest Cross-posting shortcut, 44px tap targets, stacked link input on mobile. Install: Safari dgtechworld.com/admin -> Share -> Add to Home Screen (after production approval).
Verified 2026-12-25: test-crosspost passed, tsc passed, next build passed (/admin/distribution route), local start 200 + manifest served. Hosted preview blocked: git push needs GitHub credentials in this environment; branch/commit ready to push for Netlify/Vercel preview. Migration NOT applied anywhere.
