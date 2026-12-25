# Task1 rejected fixes - evidence

Date: 2026-12-21 (America/Chicago)
Target: Supabase dev project bxjrsaeklxcxgetyyfdc (dgtechworld-db) only. Production untouched.
Branch: phase8/premium-preview
Migration: supabase/migrations/20261222040500_task1_rejected_fixes.sql (commit 0d4b4b6)

## Changes
- pickup_requests.customer_email and sell_submissions.customer_email are nullable (phone-only allowed), with check constraints requiring at least one contact and validating email format / phone 7-15 digits when present.
- device_requests.contact is NOT NULL with email-regex-or-phone (7-15 digits) validation.
- Duplicate prevention: partial unique index device_requests_open_contact_wanted_uidx on normalized contact (lower/trim email, digits-only phone) + lower/trim wanted where status='open'.
- request_device: all obsolete/void overloads dropped first (avoids 42P13 on replay when changing return type), recreated as the single 8-parameter function returning uuid, security definer, execute granted to anon/authenticated, friendly errors for consent/invalid contact/duplicate. Budget maps to max_price_cents and area is preserved in notes (no budget/area columns exist; the rejected version referenced them).
- Later-migration policies preserved: pickup_requests_consent_insert, sell_submissions_consent_insert, device_requests_admin_all, plus existing admin policies.
- Migration history recorded in dev: 20261221214700 task1_dev_request_device_consent, 20261222032000 phase8_third_audit, 20261222040500 task1_rejected_fixes.

## Acceptance tests (dev, TASK1TEST rows, cleaned up)
- pickup phone-only: PASS; pickup email-only: PASS; pickup invalid contact: PASS rejected
- sell phone-only (with required device_type/model/brand): PASS; sell no contact: PASS rejected
- device phone returns uuid: PASS; device email: PASS
- device duplicate normalized phone: PASS rejected (friendly message); duplicate normalized email: PASS rejected
- device invalid contact: PASS rejected; 6-digit phone: PASS rejected; 16-digit phone: PASS rejected
- device no consent: PASS rejected (Contact consent is required.)
- device re-request after closed: PASS
- anon role (rolled back): phone-only pickup insert, phone-only sell insert, request_device returns uuid: PASS
- admin policy device_requests_admin_all present; anon has no direct device_requests policy
- rerun: corrective migration applied, then rerun successfully (idempotent); corrected column-mapping version also rerun
- fresh replay: not run as a full database reset (would wipe dev); replay safety is by construction - timestamp after later migrations, if-exists/if-not-exists guards, and drop-all-overloads before recreating uuid function (42P13 avoidance)
- cleanup: TASK1TEST counts pickup=0 sell=0 device=0; anon tests rolled back

## Final verification
- customer_email nullable: pickup=YES sell=YES; device_requests.contact nullable=NO
- single request_device overload: 8 text/boolean params -> uuid
- unique index present; consent/admin policies present; migration history rows present
