-- Phase 3: platform listing tracking. Dev DB only until owner applies live.
alter table public.listings add column if not exists views integer not null default 0 check (views>=0);
alter table public.listings add column if not exists inquiries integer not null default 0 check (inquiries>=0);
alter table public.listings add column if not exists promo_until date;
alter table public.listings add column if not exists sold_date date;
alter table public.listings add column if not exists notes text;
-- RLS already enabled (003): admin-only policies cover listings; no anon access.
