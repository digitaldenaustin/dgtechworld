# Backup & Recovery — Digital Den OS

## What to back up
1. **Database** (products, sales, purchases, expenses, customers, listings,
   ad_spend, sell/pickup submissions, admin_allowlist, profiles).
2. **Storage objects** (`product-images`, `sell-submissions` private buckets).
3. **Configuration**: migrations in git, Vercel env var *names*, Supabase auth
   URL config + email templates + SMTP settings (never the App Password).

## Routine backup (weekly + before every migration/production change)
```bash
# DATABASE_URL from Supabase dashboard → Settings → Database (never commit it)
DATABASE_URL='postgresql://…' ./scripts/export-backup.sh
```
Store the dump off-platform (encrypted). Also export CSVs from the dashboard
(Inventory / Sales / Expenses) as a human-readable secondary copy.
Storage: Supabase dashboard → Storage, or `supabase storage cp -r` per bucket
with the CLI once linked; keep bucket folder structure (`sell/<uuid>/…`).

## Free-plan reality
Supabase Free has **no automated backups / PITR** and projects can pause after
inactivity. Manual dumps above are the recovery source until Pro. Verify
current limits before production (see COMMERCIAL_HOSTING.md).

## Recovery procedure
1. Create/restore target project (separate from the broken one if possible).
2. Apply migrations in order: `supabase/migrations/202612170001…004`.
3. Restore data: `psql "$DATABASE_URL" -f digital-den-backup-YYYY-MM-DD-HHMM.sql`
   (schema in dump may conflict with migrations — prefer `--data-only` dump
   for data restore into a freshly migrated schema).
4. Re-upload storage objects preserving paths; confirm buckets private.
5. Re-insert admin_allowlist row; reconfigure Auth Site URL/redirects,
   SMTP (owner enters App Password), token_hash templates.
6. Set Vercel env vars for the target environment only; redeploy preview;
   run RLS checks (`supabase/tests/rls_test.sql`) + anon API checks before
   pointing production traffic at it.
7. Rollback: keep previous deployment + previous DB untouched until the new
   one passes checks (see supabase/ROLLBACK.md).
