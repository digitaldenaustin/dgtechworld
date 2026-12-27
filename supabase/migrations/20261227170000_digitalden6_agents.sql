-- DigitalDen 6.0 agent queue (owner approved launch 2026-12-27).
-- Adds three NEW tables only; no existing table, price, listing, or
-- inquiry is altered. Prashanth (sales/marketing), Krishna (purchasing),
-- and Pandu (accounting) are advice/draft only: nothing here publishes,
-- messages customers, changes prices, or spends money. Owner approval
-- is recorded on agent_results and gates any later action.
--
-- NOTE: production dgtechworld-prod already has these tables (applied
-- 2026-12-27 from the 6.0 preview file, policies via is_digitalden_admin()).
-- This migration is idempotent and converges that shape: every column is
-- added IF NOT EXISTS and policies are recreated via is_admin().
-- Deploy previews point at the DEVELOPMENT Supabase project by design
-- (next.config.ts guard), so preview shows 'tables not found' until this
-- migration is also applied to the dev project -- that is expected and
-- does not mean production is broken.
--
-- Apply order: run this migration, then deploy the Agents tab (the page
-- also handles missing tables gracefully if deployed first). RLS reuses
-- the existing public.is_admin() (admin_allowlist email match) and
-- public.set_updated_at() helpers from the clean-rebuild migration.
-- The service_role key bypasses RLS -- never expose it in the Mac app,
-- browser, git, or chat. The Mac sync worker signs in as the admin or
-- stays dry-run. No secrets or customer contact details belong in
-- payload/result JSON; keep them to task metadata + drafts.

begin;

-- agent_tasks: one row per unit of agent work (draft/advice only)
create table if not exists public.agent_tasks (
  id              uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  agent           text not null check (agent in ('prashanth', 'krishna', 'pandu', 'system')),
  task_type       text not null,
  status          text not null default 'queued'
                    check (status in ('queued', 'running', 'needs_approval', 'done', 'failed', 'cancelled')),
  payload         jsonb not null default '{}'::jsonb,
  attempts        integer not null default 0 check (attempts >= 0),
  last_error      text,
  created_by      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
comment on table public.agent_tasks is
  'DigitalDen 6.0: advice/draft tasks for Prashanth/Krishna/Pandu. Approval-gated; no auto-publish/contact/price change.';
comment on column public.agent_tasks.idempotency_key is
  'Unique per logical task (device-id + local task id). Retries reuse the same key so duplicates are rejected.';
create index if not exists agent_tasks_status_created_idx
  on public.agent_tasks (status, created_at);
create index if not exists agent_tasks_agent_status_idx
  on public.agent_tasks (agent, status);

-- agent_results: one result per task (idempotent on retry)
create table if not exists public.agent_results (
  id              uuid primary key default gen_random_uuid(),
  task_id         uuid not null references public.agent_tasks (id) on delete cascade,
  idempotency_key text not null unique,
  agent           text not null check (agent in ('prashanth', 'krishna', 'pandu', 'system')),
  summary         text not null default '',
  result          jsonb not null default '{}'::jsonb,
  needs_approval  boolean not null default true,
  status          text not null default 'needs_approval'
                    check (status in ('needs_approval', 'approved', 'rejected')),
  approved_at     timestamptz,
  approved_by     text,
  created_at      timestamptz not null default now(),
  constraint agent_results_one_per_task unique (task_id)
);
comment on table public.agent_results is
  'DigitalDen 6.0: agent draft/advice results. Owner approve/reject recorded in status + approved_at/approved_by.';
-- If an earlier preview shape of agent_results exists without status, add it.
alter table public.agent_results
  add column if not exists status text not null default 'needs_approval'
  check (status in ('needs_approval', 'approved', 'rejected'));
create index if not exists agent_results_created_idx
  on public.agent_results (created_at desc);

-- sync_state: per-device outbound sync cursor/revision (Mac worker)
create table if not exists public.sync_state (
  device_id      text primary key,
  revision       bigint not null default 0 check (revision >= 0),
  last_cursor    text,
  last_synced_at timestamptz,
  last_status    text check (last_status in ('ok', 'dry-run', 'retry', 'error')),
  updated_at     timestamptz not null default now()
);
comment on table public.sync_state is
  'DigitalDen 6.0: one row per syncing device (owner Mac). Revision mismatch = conflict; stop and review, never overwrite silently.';

-- Converge any earlier shape (e.g. prod preview-file tables) to this schema.
alter table public.agent_tasks
  add column if not exists idempotency_key text,
  add column if not exists agent text,
  add column if not exists task_type text,
  add column if not exists status text not null default 'queued',
  add column if not exists payload jsonb not null default '{}'::jsonb,
  add column if not exists attempts integer not null default 0,
  add column if not exists last_error text,
  add column if not exists created_by text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
alter table public.agent_results
  add column if not exists task_id uuid,
  add column if not exists idempotency_key text,
  add column if not exists agent text,
  add column if not exists summary text not null default '',
  add column if not exists result jsonb not null default '{}'::jsonb,
  add column if not exists needs_approval boolean not null default true,
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by text,
  add column if not exists created_at timestamptz not null default now();
alter table public.sync_state
  add column if not exists revision bigint not null default 0,
  add column if not exists last_cursor text,
  add column if not exists last_synced_at timestamptz,
  add column if not exists last_status text,
  add column if not exists updated_at timestamptz not null default now();
create unique index if not exists agent_tasks_idempotency_key_uidx
  on public.agent_tasks (idempotency_key);
create unique index if not exists agent_results_idempotency_key_uidx
  on public.agent_results (idempotency_key);
create unique index if not exists agent_results_task_id_uidx
  on public.agent_results (task_id);

drop trigger if exists agent_tasks_set_updated_at on public.agent_tasks;
create trigger agent_tasks_set_updated_at
  before update on public.agent_tasks
  for each row execute function public.set_updated_at();
drop trigger if exists sync_state_set_updated_at on public.sync_state;
create trigger sync_state_set_updated_at
  before update on public.sync_state
  for each row execute function public.set_updated_at();

-- Row Level Security: admin-only (existing is_admin), no anon access
alter table public.agent_tasks   enable row level security;
alter table public.agent_results enable row level security;
alter table public.sync_state    enable row level security;

drop policy if exists agent_tasks_admin_all on public.agent_tasks;
create policy agent_tasks_admin_all on public.agent_tasks
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists agent_results_admin_all on public.agent_results;
create policy agent_results_admin_all on public.agent_results
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists sync_state_admin_all on public.sync_state;
create policy sync_state_admin_all on public.sync_state
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.agent_tasks   from anon;
revoke all on public.agent_results from anon;
revoke all on public.sync_state    from anon;
grant select, insert, update, delete on public.agent_tasks   to authenticated;
grant select, insert, update, delete on public.agent_results to authenticated;
grant select, insert, update, delete on public.sync_state    to authenticated;

-- Refresh PostgREST schema cache so new tables are visible immediately.
notify pgrst, 'reload schema';

commit;

-- Rollback (drops only the 6.0 tables; existing data untouched):
--   drop table if exists public.agent_results;
--   drop table if exists public.agent_tasks;
--   drop table if exists public.sync_state;
