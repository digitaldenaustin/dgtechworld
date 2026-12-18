-- Phase 5 expansion: deal intelligence fields. Dev DB only; admin RLS
-- already on these tables (migration 010). Manual data only.
alter table public.saved_searches add column if not exists model text;
alter table public.saved_searches add column if not exists condition text;
alter table public.sourcing_deals add column if not exists seller text;
alter table public.sourcing_deals add column if not exists condition text;
alter table public.sourcing_deals add column if not exists price_history jsonb not null default '[]'::jsonb;
alter table public.sourcing_deals add column if not exists source_label text not null default 'manual'
  check (source_label in ('manual','live'));
alter table public.price_comps add column if not exists kind text not null default 'sold'
  check (kind in ('sold','asking'));
