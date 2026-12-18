#!/usr/bin/env bash
# Export Digital Den OS database. Requires DATABASE_URL for the target project
# (Supabase dashboard -> Settings -> Database). Never commit the output.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL first (dev or prod, be deliberate)}"
out="digital-den-backup-$(date +%F-%H%M).sql"
pg_dump "$DATABASE_URL" --no-owner --no-privileges > "$out"
echo "Wrote $out — store it off-platform, it contains private business data."
