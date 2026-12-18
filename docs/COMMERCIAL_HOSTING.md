# Commercial Hosting Requirements — verify before production

⚠️ Pricing/terms below are from general knowledge at build time; **re-verify
on vendor pricing pages before activating production** — do not rely on this
file as a quote.

## Vercel
- **Hobby plan is for personal/non-commercial use.** A business storefront
  (Digital Den Austin selling electronics) requires **Vercel Pro**
  (historically ~$20/user/month) for commercial use, plus usage overages.
- Preview deployments on Hobby are fine for development/testing.
- Mandatory recurring cost at production: **Vercel Pro seat(s)**.

## Supabase
- **Free**: limited DB size (~500 MB), storage (~1 GB), bandwidth, monthly
  active users; project may **pause after inactivity**; **no automated
  backups/PITR**; email template editing requires custom SMTP (done: Gmail).
- **Pro** (historically ~$25/project/month): daily backups, no pausing,
  higher limits, PITR add-on. Not strictly mandatory at launch volume, but
  strongly recommended once real orders/customers depend on it.
- Custom SMTP via Gmail: $0, but Gmail sending limits + deliverability
  warnings; a transactional provider (Resend/Postmark/SES) is a later
  upgrade, free tiers exist.

## Other
- Domain dgtechworld.com: existing registrar renewal (owner-managed).
- No payment processor yet (cash/local model); adding checkout adds
  Stripe etc. fees + sales-tax obligations — separate approval.

## Bottom line
Development/preview: $0 added. Production minimum: **Vercel Pro**.
Recommended: + Supabase Pro. Nothing activated by this document.
