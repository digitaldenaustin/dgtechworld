-- Phase 5: sourcing command center. Dev DB only until owner applies live.
-- Admin-only RLS (is_admin allowlist); no anon access. Manual import only:
-- no scraping, auto-messaging, or auto-purchase is represented here.
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  platform text not null,
  category text,
  keywords text not null default '',
  max_price_cents integer check (max_price_cents is null or max_price_cents >= 0),
  radius_miles integer not null default 60 check (radius_miles between 1 and 200),
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.sourcing_deals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  platform text not null,
  url text,
  asking_price_cents integer not null default 0 check (asking_price_cents >= 0),
  category text,
  location text,
  status text not null default 'new'
    check (status in ('new','watching','contacted','inspecting','bought','passed','expired')),
  expected_resale_cents integer check (expected_resale_cents is null or expected_resale_cents >= 0),
  target_profit_cents integer not null default 10000,
  expenses_cents integer not null default 0,
  search_id uuid references public.saved_searches(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.price_comps (
  id uuid primary key default gen_random_uuid(),
  item text not null,
  category text,
  source text not null,
  price_cents integer not null check (price_cents > 0),
  comp_date date not null default current_date,
  url text,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.saved_searches enable row level security;
alter table public.sourcing_deals enable row level security;
alter table public.price_comps enable row level security;
drop policy if exists saved_searches_admin_all on public.saved_searches;
create policy saved_searches_admin_all on public.saved_searches
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists sourcing_deals_admin_all on public.sourcing_deals;
create policy sourcing_deals_admin_all on public.sourcing_deals
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists price_comps_admin_all on public.price_comps;
create policy price_comps_admin_all on public.price_comps
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
