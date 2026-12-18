-- Phase 4: marketing campaigns + wanted-device requests. Dev DB only
-- until owner applies live. Admin-only RLS (is_admin allowlist); no anon access.
create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  platform text not null check (platform in ('Facebook','Instagram','OfferUp','Google','Organic')),
  objective text,
  status text not null default 'planned'
    check (status in ('planned','active','paused','completed')),
  start_date date, end_date date,
  planned_budget_cents integer not null default 0 check (planned_budget_cents >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.device_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  contact text,
  wanted text not null,
  category text,
  max_price_cents integer check (max_price_cents is null or max_price_cents >= 0),
  consent boolean not null default false,
  notify_restock boolean not null default false,
  notify_price_drop boolean not null default false,
  status text not null default 'open' check (status in ('open','matched','closed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Campaign attribution for spend rows
alter table public.ad_spend add column if not exists campaign_id uuid
  references public.marketing_campaigns(id) on delete set null;
alter table public.marketing_campaigns enable row level security;
alter table public.device_requests enable row level security;
drop policy if exists marketing_campaigns_admin_all on public.marketing_campaigns;
create policy marketing_campaigns_admin_all on public.marketing_campaigns
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists device_requests_admin_all on public.device_requests;
create policy device_requests_admin_all on public.device_requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Notifications are prepared in-app only; sending requires owner approval
-- and a consented channel. No anon insert: requests are recorded by admin
-- (or a future approved public form with its own abuse controls).
