# PHASE 7 TRACKER — Customer acquisition & sales growth
Updated 2026-12-17. Dev branch only; no external publishing/spend/production.
## Completed
- 7A audit (parent browser): Page "DigitalDen" id 61580648241305, 0 followers, blank branding, health Fair; portfolio "Thomas Gannon" unverified/ads stopped/no ad account; IG @thom_gans 9 followers; 3 empty catalogs, no Shop. **Identity mismatch flagged — owner confirmation before any live change.** Audit+preview: goal workspace Phase7/docs/facebook-audit-7a.md
- 7B assets generated (goal workspace files/Phase7/): profile logo 1024, FB cover 1640x924, 6 post PNGs + EN/ES captions, 6 Story 1080x1920, 6 product MP4 Reels 1080x1920 (13.8-15.0s, exact photos, silent AAC), combined inventory MP4, brand intro MP4, we-buy MP4, carousel intro+6, pinned post EN/ES. 33 exact photos re-fetched via anon signed URLs (10/5/4/2/8/4 verified).
- 7C: 30-day calendar CSV/MD, group research (4 groups, rules noted), platform-per-item recommendations, ad simulations $50/100/150/300 break-even.
- 7D: lib/phase7.ts drafts/approval/scheduling/manual-upload workflow in /admin/marketing, duplicate-safe IDs, stale-draft protection, UTM links, 10 reel templates (testimonial = template only, genuine feedback required), migration 013 content_drafts+referral_codes (admin RLS). Graph API feasibility doc; manual Business Suite workflow until permissions+approval.
- 7E: existing aging/diagnostics + stale content flags; price recs advisory only.
- 7F: wanted matching (existing), referral codes table (incentive 0/inactive until approval), weekly report computed in dashboard.
## Pending / blockers / approvals
- Owner: confirm Thomas Gannon/@thom_gans ownership; approve Page redesign preview; pinned post publish; production+compliance before ads/GBP/catalog; six purchase costs; iPhone check.
- More local groups research with per-group rules; OfferUp deferred by owner.
- Migration 013 verified applied live 2026-12-17 (anon probe: permission denied 42501, table exists, anon correctly revoked). Draft-disappear bug was frontend-only (React state, never persisted); fixed: drafts load/upsert Supabase content_drafts, localStorage mirror/fallback with on-page storage label, approved/scheduled survive reload.
- 30-day calendar weekday off-by-one fixed (America/Chicago date + noon-UTC arithmetic; 2026-12-18 = Friday).
- Owner deferred ALL Instagram work 2026-12-17: Instagram removed from publishing-center/campaign/listing platform options; historical IG data still displays. Do not create/modify/connect/disconnect IG. Focus Facebook + website; Page stays "DigitalDen" per owner.
## Files changed
lib/phase7.ts, app/admin/(os)/marketing/page.tsx, supabase/migrations/202612170013_phase7_content.sql, docs/PHASE7_TRACKER.md; assets in goal workspace Phase7/.
## Tests
See commit; npm test + build.

## Rebrand 2026-12-17 (owner directive)
- Official brand **DigitalDen** everywhere (website/admin/metadata/JSON-LD/OG/templates/docs/assets); Austin only service-area/SEO/geo. Tagline unchanged. Catalog DigitalDen Inventory, ads DigitalDen Ads, admin DigitalDen OS, preferred FB username @DigitalDen. Domain dgtechworld.com + email unchanged. Historical migrations left as-is (applied history). Instagram deferred entirely. Thomas Gannon portfolio/assets not to be modified; new Page/portfolio plan prepared in goal Phase7/docs (pending approval).
