# Supabase — Digital Den OS

**Status: existing project found, paused, not wired up.** Org
"digitaldenaustin's Org" (Free) has project `dgtechworld-db`, region us-east-2,
status **paused**. Vercel has zero env vars, packages were never imported, and
`docs/ROADMAP.md` Phase 2 is future work — so nothing is connected to production.
Awaiting owner decision: restore `dgtechworld-db` (us-east-2; acceptable, though
us-east-1 would co-locate with Vercel iad1) vs create new `digital-den-austin`
in us-east-1. Do not create/restore/spend without owner approval. Migrations in
this repo apply to either choice.

## Prepared project spec (for owner approval)
- Name: `digital-den-austin` · Plan: Free · Region: **us-east-1 (North Virginia)**
  - Justification: Vercel functions for dgtechworld.com run in iad1 (US East);
    co-locating Postgres there minimises server-function→DB latency. Page delivery
    to Austin buyers is via Vercel CDN either way.
- Apply: `supabase link --project-ref <ref> && supabase db push`
  (migrations in `supabase/migrations/`, version-controlled).
- After creation: insert owner email into `admin_allowlist` via SQL editor
  (only service role can; there is intentionally no self-service path),
  create the Auth user, set env vars (below), run `supabase/tests/rls_test.sql`
  against the dev project before any production data.

## Environment separation
| Where | Supabase project | Vars |
|---|---|---|
| Local dev `.env.local` | local `supabase start` or dev project | NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY |
| Vercel Preview scope | dev project | same names, preview values |
| Vercel Production scope | prod project | same names, production values |
- `SUPABASE_SERVICE_ROLE_KEY` is server-only, never `NEXT_PUBLIC_`, never in
  frontend code; `lib/supabase/server.ts` guards with `server-only` import.
  Prefer not setting it at all unless a server job needs it.
- `ADMIN_DEV_PASSCODE`: local dev only, never set in Vercel production.

## Backups (honest free-plan limits)
- Free plan: daily backups are NOT guaranteed/PITR is a paid add-on; do not rely
  on Supabase alone. Export regularly: `supabase db dump --data-only > backup.sql`
  or `pg_dump "$DATABASE_URL" > backup-$(date +%F).sql`, store off-platform.
  A helper is in `scripts/export-backup.sh`. Test restores on the dev project.
