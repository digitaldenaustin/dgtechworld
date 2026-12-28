# DigitalDen cloud worker + iPhone publish queue

Owner-authorized gap-closing (2026-12-27). Preview PR only until the owner
approves production. $0, no AI key required, no real publishing or customer
contact from the cloud or the browser.

## What runs where

- `netlify/functions/daily-brief.mts` — Netlify Scheduled Function,
  daily 14:00 UTC (9 AM CDT / 8 AM CST). Scheduled functions run on the
  **production deploy only**, never on deploy previews. Deterministic:
  reads `agent_tasks`, `agent_results`, `pickup_requests`,
  `sell_submissions`, `products`, and (if present) `distribution_tasks`
  via Supabase REST, then inserts idempotent `agent_tasks`:
  - `daily_brief` (system, done; brief text + counts in payload)
  - `inquiry_followup` (prashanth, queued) per open pickup/sell inquiry
    older than 24h — payload has table/id/status/age/device only, **no
    customer name, email, or phone**
  - `inventory_aging` (krishna, queued, once per ISO week) per published
    available product older than 14 days
  - `publish_queue_review` (prashanth, queued) when distribution tasks
    are `pending_approval`
  Dedupe is by `idempotency_key` (`cloud:…:<America/Chicago date>`), so
  reruns/retries never duplicate. The Mac agents/owner act on queued
  tasks; this worker never publishes, messages, reprices, or spends.
- Agents tab (`/admin/agents`) gains a **Publish queue** section
  (`publish-*`/`publish_*` agent tasks) with **Approve to publish**:
  it sets the task `status='queued'` + `payload.approved_to_publish`
  for the Mac worker to execute — no publish execution from the browser.
  Reject sets `status='cancelled'`. An **Inquiry follow-up drafts**
  section lists `inquiry_followup` tasks/drafts with the existing
  approve/reject flow and a graceful empty state.

## Env vars the owner must set in Netlify (names only)

Set in Netlify → Site configuration → Environment variables, scoped to
the **Production** context only:

| Name | Required | Notes |
|---|---|---|
| `SUPABASE_URL` | yes (or existing `NEXT_PUBLIC_SUPABASE_URL` is reused) | Production Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | **Production context only.** `next.config.ts` fails preview builds that see a service-role key, by design. Never commit or paste in chat. |
| `DIGITALDEN_WORKER_ENABLED` | no | Set `0` as a kill switch; default on |
| `DIGITALDEN_CLOUD_AI_ENABLED` | no | Default OFF, documented only — no AI is called today. A future free cloud-AI narration step would also need its own key env (e.g. `DIGITALDEN_CLOUD_AI_API_KEY`) and separate owner approval |

If the Supabase env vars are missing, the function logs and no-ops
(HTTP 200) — the site is unaffected, but no brief/tasks are written.

## Honest limits

- Scheduled functions only start running after this reaches the
  production branch/deploy; the preview PR cannot prove the schedule.
  First proof is the function log + a `cloud:daily-brief:<date>` row in
  `agent_tasks` the morning after production deploy.
- Preview Agents tab points at the development Supabase project (by
  design); publish-queue/follow-up sections show empty states there
  unless dev has matching rows.
- "Approve to publish" only queues work. Actual posting still depends
  on the Mac worker implementing `publish-*` execution; until then
  approved tasks wait visibly as "approved · waiting for Mac".
- Inquiry follow-up drafts still need the Mac agent (or owner) to write
  them; the cloud worker only queues the task.
