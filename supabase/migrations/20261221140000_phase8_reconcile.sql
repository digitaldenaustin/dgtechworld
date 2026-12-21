-- Phase 8 reconciliation: idempotent, preview-first. Do not rewrite applied migrations.
alter table if exists public.inquiries add column if not exists status text;
alter table if exists public.inventory add column if not exists sale_price_cents integer;
alter table if exists public.inventory add column if not exists sold_at timestamptz;
create index if not exists device_requests_status_created_idx on public.device_requests (status, created_at desc);
