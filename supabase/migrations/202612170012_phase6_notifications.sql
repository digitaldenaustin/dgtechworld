-- Phase 6: in-app notification preferences (single admin row).
-- No external sending: notifications are computed in-app from existing data.
create table if not exists public.notification_prefs (
  id uuid primary key default gen_random_uuid(),
  aging boolean not null default true,
  follow_up boolean not null default true,
  missing_cost boolean not null default true,
  daily_summary boolean not null default true,
  weekly_report boolean not null default true,
  price_drops boolean not null default true,
  frequency text not null default 'daily'
    check (frequency in ('daily','weekly','off')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
drop policy if exists notification_prefs_admin_all on public.notification_prefs;
create policy notification_prefs_admin_all on public.notification_prefs
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.notification_prefs from anon;
grant select, insert, update, delete on public.notification_prefs to authenticated;
