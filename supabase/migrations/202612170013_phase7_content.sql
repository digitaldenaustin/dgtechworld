-- Phase 7: content drafts/approval/scheduling + referral codes.
-- Admin-only; no external publishing credentials stored here.
create table if not exists public.content_drafts (
  id text primary key,
  product_id uuid references public.products(id) on delete set null,
  platform text not null, format text not null,
  language text not null default 'en' check (language in ('en','es')),
  caption text not null default '', asset_name text,
  status text not null default 'draft'
    check (status in ('draft','approved','scheduled','published','failed','cancelled')),
  scheduled_for timestamptz, external_url text,
  price_at_creation_cents integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, customer_name text,
  incentive_cents integer not null default 0, -- 0 until owner approves an incentive
  active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.content_drafts enable row level security;
alter table public.referral_codes enable row level security;
drop policy if exists content_drafts_admin_all on public.content_drafts;
create policy content_drafts_admin_all on public.content_drafts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists referral_codes_admin_all on public.referral_codes;
create policy referral_codes_admin_all on public.referral_codes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.content_drafts, public.referral_codes from anon;
grant select, insert, update, delete on public.content_drafts, public.referral_codes to authenticated;
