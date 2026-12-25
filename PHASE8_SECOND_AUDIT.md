# Phase 8 second audit — evidence (preview only, no production)

Branch: `phase8/premium-preview` · PR #4 · Date: 2026-12-21

## Findings fixed
- SQL migration `20261221140000_phase8_reconcile.sql` contained unquoted literals/regexes (invalid SQL) and a `p_min_condition` parameter that did not match the client's `p_condition`. Rewritten with quoted literals, phone-or-email validation, consent check, budget bounds, old 7-arg overload revoked, `contact_consent` columns, `customer_email` nullable, and insert policies requiring consent + valid phone OR email. Commit `880e80a`.
- Phone-or-email was label-only: InquiryForm still required a valid email in JS and sent no `contact_consent` (new RLS would reject it); SellForm still required `customer_email`. Both now accept phone OR email, send `contact_consent: true`, and send `null` instead of empty email. DeviceRequestForm now validates contact client-side. Commit `1fb4e89`.
- Prefill: inventory device-request form received search + max price but not category, and its category options (Consoles/Laptops) did not match inventory categories. Category is now passed and included in the remount key; options align to Phones/VR/Tablets/Gaming/Computers/Cameras/Wearables/Audio/Other.
- Mobile 600–700px: product and category grids stayed 2-column until 640/1024px and the category section was a duplicated nested container. Grids now switch to 3 columns at 600px and the nested section is removed.
- Photography: category alt text claimed "studio photography" for illustrative imagery; now "(illustrative image)" on all 8.
- Workflows: none existed. Added `.github/workflows/ci.yml` (PR + `phase8/**` pushes, read-only permissions, `npm ci`, `npx tsc --noEmit`, SQL unquoted-literal guard, no deploy step). Commit `fb9b19b`.

## Not verified / still open
- Migration has not been applied to any database from this session; apply to the Supabase preview branch and test phone-only and email-only inserts for sell, pickup, and device request before merging.
- 600–700px layout was fixed by breakpoint inspection, not by a resized-viewport screenshot.
- No production deploy, merge, or production database change was made.
