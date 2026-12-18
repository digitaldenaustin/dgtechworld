-- Digital Den Austin / Digital Den OS — initial schema
-- Project to create (owner approval required, do not auto-create):
--   name: digital-den-austin, plan: Free, region: us-east-1 (North Virginia)
--   Why: Vercel functions for dgtechworld.com were observed in iad1 (US East,
--   N. Virginia); co-locating Postgres in us-east-1 minimises DB latency.
--   Austin customers are served by Vercel's edge/CDN for pages; DB region
--   mainly affects server-function -> database round trips.
-- Apply with: supabase link --project-ref <ref> && supabase db push
-- Dev/prod separation: use a separate Supabase project (or local `supabase start`)
-- for development; never point .env.local at production. In Vercel, set env vars
-- per scope: Preview -> dev project, Production -> prod project.

create extension if not exists pgcrypto;

create table public.admin_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_allowlist
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email',''))
  );
$$;

create type public.product_status as enum
  ('available','pending','sold','reserved','testing','repair','parts_only','not_listed','archived');

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_title text,
  category text not null,
  brand text not null,
  model text,
  storage text,
  color text,
  condition text not null default 'Good',
  status public.product_status not null default 'testing',
  is_published boolean not null default false,
  summary text not null default '',
  description text,
  highlights text[] not null default '{}',
  included text[] not null default '{}',
  notes text[] not null default '{}',          -- public purchase notes
  defects text,                                 -- public, disclosed honestly
  testing_notes text,
  battery_health text,
  carrier_lock text,
  activation_lock text,
  accessories text,
  box_included boolean,
  -- private fields (never in public view)
  serial_imei_private text,
  purchase_date date,
  purchase_cost numeric(12,2),
  purchase_source text,
  supplier text,
  repair_cost numeric(12,2) not null default 0,
  transport_cost numeric(12,2) not null default 0,
  advertising_cost numeric(12,2) not null default 0,
  expected_price numeric(12,2),
  minimum_price numeric(12,2),
  list_price numeric(12,2),
  private_notes text,
  listing_date date,
  sold_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- duplicate serial/IMEI prevention (when present)
create unique index products_serial_unique
  on public.products (serial_imei_private)
  where serial_imei_private is not null and serial_imei_private <> '';

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_preference text,
  contact_value text,
  interests text,
  consent boolean not null default false,
  referral_source text,
  status text not null default 'new_inquiry',
  notes text,
  created_at timestamptz not null default now()
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  purchase_date date not null default current_date,
  cost numeric(12,2) not null check (cost >= 0),
  source text, supplier text, notes text,
  created_at timestamptz not null default now()
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  sale_date date not null default current_date,
  platform text not null default 'local',
  sale_price numeric(12,2) not null check (sale_price >= 0),
  fees numeric(12,2) not null default 0,
  shipping_cost numeric(12,2) not null default 0,
  packaging_cost numeric(12,2) not null default 0,
  other_expenses numeric(12,2) not null default 0,
  cost_basis numeric(12,2) not null default 0,
  net_profit numeric(12,2) generated always as
    (sale_price - fees - shipping_cost - packaging_cost - other_expenses - cost_basis) stored,
  notes text,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null,
  vendor text,
  amount numeric(12,2) not null check (amount >= 0),
  product_id uuid references public.products(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  platform text not null,
  external_url text,
  list_price numeric(12,2),
  status text not null default 'draft',
  listed_date date,
  created_at timestamptz not null default now(),
  unique (product_id, platform, status)
);

create table public.ad_spend (
  id uuid primary key default gen_random_uuid(),
  spend_date date not null default current_date,
  platform text not null,
  campaign text,
  amount numeric(12,2) not null check (amount >= 0),
  impressions int, clicks int, messages int, qualified_inquiries int,
  sales_attributed int, revenue_attributed numeric(12,2),
  notes text,
  created_at timestamptz not null default now()
);

create table public.sell_submissions (
  id uuid primary key default gen_random_uuid(),
  brand text, model text not null, storage text, carrier text,
  condition text, defects text, included text,
  asking_price numeric(12,2),
  contact_name text, contact_value text not null,
  photo_paths text[] not null default '{}',
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- Public view: ONLY published available/pending products, NO private fields
create view public.public_products as
select p.id, p.slug, p.title, p.short_title, p.category, p.brand, p.model,
       p.storage, p.color, p.condition, p.status, p.summary, p.description,
       p.highlights, p.included, p.notes, p.defects, p.testing_notes,
       p.battery_health, p.carrier_lock, p.list_price as price,
       p.listing_date, p.created_at,
       coalesce((select jsonb_agg(jsonb_build_object('storage_path', i.storage_path,
                        'alt_text', i.alt_text) order by i.sort_order)
                 from public.product_images i where i.product_id = p.id), '[]'::jsonb) as images
from public.products p
where p.is_published and p.status in ('available','pending');

-- RLS: deny by default
alter table public.admin_allowlist enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.customers enable row level security;
alter table public.purchases enable row level security;
alter table public.sales enable row level security;
alter table public.expenses enable row level security;
alter table public.listings enable row level security;
alter table public.ad_spend enable row level security;
alter table public.sell_submissions enable row level security;

-- Admin full access (allowlisted authenticated users only)
do $$
declare t text;
begin
  foreach t in array array['products','product_images','customers','purchases',
                           'sales','expenses','listings','ad_spend','sell_submissions']
  loop
    execute format('create policy admin_all on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Allowlist readable only by admins themselves (no self-service escalation:
-- no insert/update/delete policies => only service role / SQL editor can add admins)
create policy allowlist_read on public.admin_allowlist
  for select to authenticated using (public.is_admin());

-- Public: read published products via view only; no direct base-table access.
revoke all on public.products from anon, authenticated;
grant select on public.public_products to anon, authenticated;

-- Public: submit a sell form (insert only, cannot read others' submissions)
create policy sell_insert on public.sell_submissions
  for insert to anon, authenticated with check (status = 'new');

-- Storage bucket for product photos (create in dashboard or via SQL below)
insert into storage.buckets (id, name, public)
values ('product-images','product-images', true)
on conflict (id) do nothing;
-- Public read of product images; admin-only write
create policy product_images_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');
create policy product_images_admin_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
create policy product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
-- Private bucket for sell-submission photos (no public read)
insert into storage.buckets (id, name, public)
values ('sell-submissions','sell-submissions', false)
on conflict (id) do nothing;
create policy sell_photos_insert on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'sell-submissions');
create policy sell_photos_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'sell-submissions' and public.is_admin());
