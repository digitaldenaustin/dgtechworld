-- ============================================================================
-- 202612170002 — DOCUMENTED NO-OP (superseded by 202612170003_clean_rebuild)
--
-- History, accurately: the original version of this file attempted to
-- reconcile the legacy live schema of dgtechworld-db. Its deployment FAILED
-- (ERROR: column "price_cents" does not exist) and rolled back; it was never
-- recorded in supabase_migrations.schema_migrations (only 202612170001
-- 'init' is applied). The owner then approved a clean rebuild of the EMPTY
-- development database instead of further legacy reconciliation.
--
-- This file is intentionally a no-op so the migration sequence
-- 001 -> 002 -> 003 applies cleanly in order on any environment, and so the
-- failed 002 can never block 003. Do not add schema changes here.
-- ============================================================================

select 1;
