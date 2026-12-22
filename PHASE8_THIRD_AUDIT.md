# Phase 8 third audit — fixes (preview/dev only, no production)

Branch: `phase8/premium-preview`. No production deploy, no production database change.
The new migration is committed for preview/dev review only and was not applied to prod.

## Findings fixed
1. **Migration variants / policies consent** — `202612170003_clean_rebuild.sql` left
   `sell_submissions_public_insert` and `pickup_requests_public_insert` in place beside
   the later consent policies. Permissive RLS policies are OR-ed, so anonymous inserts
   without `contact_consent` were still allowed. `request_device`'s 7-argument overload
   (no consent) also survived the 8-argument `CREATE OR REPLACE`, with PUBLIC execute
   never revoked. New migration `20261222032000_phase8_third_audit.sql` drops the legacy
   insert variants and the 7-arg overload, recreates one consent+status+length-checked
   insert policy per table, adds NOT VALID consent check constraints (legacy rows
   untouched), and revokes PUBLIC execute on the consent RPC.
2. **Explicit consent UI** — Inquiry and Sell hardcoded `contact_consent: true`; the
   device form had an English-only checkbox. All three now render a required, bilingual
   `ContactConsent` checkbox ("not consent to marketing") and submit its real value.
3. **Prefill button** — no prefill existed. Optional, unchecked "remember on this
   device" stores name/email/phone in localStorage only after a successful submit;
   a "Use my saved contact info" button (plus Clear) appears on later visits.
   Nothing is auto-filled.
4. **Mobile hero / 600–700px header** — hero stayed stacked and the header hid primary
   nav (bottom nav only) until 768px. At >=600px the hero is two-column, primary nav
   shows (tighter padding, phone number text deferred to lg, duplicate CTA hidden
   600–767px), bottom nav and its page padding end at 600px.
5. **Photography assets** — marketing images verified present (1600x1000, illustrative
   labelling already in place); category alt text was English-only, now bilingual
   (`altEs`), and hero `sizes` matches the new 600px breakpoint.
6. **Trip / conversion / analytics / bilingual** — added a bilingual "Before you go:
   confirm first, skip the wasted trip" section (confirm availability/price/pickup
   window before travelling). `lib/analytics.ts` emits privacy-safe conversion events
   (`inquiry_submit`, `sell_submit`, `device_request_submit`; no PII, respects
   Do Not Track, only forwards to an already-present dataLayer — no new tracker).

## Evidence
- `npm run build` — passes (all routes listed, /sell and /request-device static).
- Local production server on port 3100: `GET /` 200 (56,676 bytes) containing
  "Before you go: confirm first, skip the wasted trip", `contact_consent`, and
  `min-[600px]:flex`; `GET /sell` contains the explicit consent sentence.
- Not verified: live Supabase policy behaviour (migration not applied anywhere in
  this pass) and real-device rendering at 600–700px. Apply the migration to a
  preview/dev Supabase project and test anon inserts with/without consent before
  any production decision.
