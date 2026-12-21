# DigitalDen development tracker

Base development/digital-den-os at 6ac5f1c. This branch is isolated. No production release, external outreach or billing changes approved.

## Built locally

- Products ahead of category art, compact mobile header and two-column cards. Preserve illustrative labels.
- Request a device on home and inventory, EN/ES. Search and budget prefill. No reservations, deposits or automated email.
- Migration 014 adds a write-only RPC using the existing device_requests table. Direct anonymous reads are forbidden. Repeat identical requests within 24 hours are suppressed. Limit five submissions per address per hour and 100 website submissions overall per hour. No email ownership verification. Review abuse controls before public launch.
- Today shows open requests, an admin review link and a round-trip profitability estimate. Travel defaults are hypothetical. Review model variants manually. Marketing displays budget and contact with consent and can close requests.
- Sell intake includes optional ZIP and availability in details. Restore missing pricing and device details in the inquiry summary.
- Apex metadata, sitemap and OG links. Production builds no longer show demo inventory on catalog failure.

## Verification and release

- Run npm ci, npm test and npm run build. Local checks used Node 24, isolated PGlite with migration 007 and stub admin function, and Chromium with synthetic data through a local transport substitute.
- Before deployment confirm the target branch and environment. Do not merge into an auto-deploying branch for review. Use an isolated database with no live notification hooks.
- Apply 014 only to an approved test project. Check anon and non-admin read/write denial, admin request visibility and closure across reload, failed submission and retry, EN/ES and real iPhone form/photo usability. Keep secrets and test data out of git.
- Roll back UI before disabling the RPC. Revoke execute on public.request_device(text,integer,text,text,text,boolean) from anon and authenticated. Preserve existing request records.

## Remaining work

- Validate actual hosted auth and production integration separately. Monitor quota suppression and catalog errors. Add contact withdrawal and retention process.
- Reconcile real purchase costs, linked expenses and unverified transactions before introducing profit targets. Compare sourcing routes using actual mileage and completed sales.
- Review acquisition attribution, seller-to-purchase workflow, appointment confirmation and buyer follow-up. Leave customer messages, social publishing and price changes under owner control.
- Public repository review covered current source with basic secret patterns only. No historical or hosted secret audit. Check deployment mappings, backups and bot credential rotation privately.
