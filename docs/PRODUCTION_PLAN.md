# Production Deployment Plan — NOT ACTIVATED

No production changes until owner explicitly approves. Dev/preview stays on
`dgtechworld-db` (bxjrsaeklxcxgetyyfdc) + Vercel Preview env vars.

## Architecture
- **Separate production Supabase project** (new project, e.g.
  `digital-den-austin-prod`, US region near Austin). Dev data never copied
  except owner-confirmed real inventory.
- Apply migrations 001→004 fresh; verify schema/policies/RLS exactly as dev.
- Vercel **Production** env vars only: `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (prod values). No service-role key
  in frontend; server-only if ever needed.
- Auth: Site URL `https://www.dgtechworld.com/auth/callback`; exact redirect
  URLs for www + apex callback/set-password; signups OFF; allowlist owner only.
- Custom SMTP (Gmail App Password entered by owner) + token_hash templates.
- Storage buckets private; published photos via signed URLs only.

## Pre-launch checklist
- [ ] Owner iPhone testing on preview signed off
- [ ] Commercial hosting resolved (see COMMERCIAL_HOSTING.md — Vercel Pro)
- [ ] TX sales-tax / work-authorization compliance verified by professionals
- [ ] Real inventory confirmed (availability, costs, photos); seed removed
- [ ] Backup taken + recovery rehearsed on a scratch project
- [ ] Merge `development/digital-den-os` → `main` (owner approval = deploy)
- [ ] Post-deploy: anon API checks, admin login, sell-form photo test,
      storefront catalog, robots/sitemap, Search Console
- [ ] Rollback: Vercel instant rollback to previous production deployment;
      DB untouched by code rollback

## Costs at activation (verify current pricing first)
Vercel Pro (commercial use), Supabase Free initially (upgrade triggers:
backups/PITR, no pausing, storage/DB limits), domain already owned,
Gmail SMTP $0 (deliverability limits; consider transactional provider later).
