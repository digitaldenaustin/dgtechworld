// DigitalDen always-on cloud worker (owner-authorized gap-closing, 2026-12-27).
//
// Netlify Scheduled Function: runs daily on the PRODUCTION deploy only
// (Netlify never runs scheduled functions on deploy previews / branch
// deploys). Deterministic, no AI key required, $0: it reads the agent
// queue + inquiries + inventory from Supabase (REST, service role) and
// writes idempotent agent_tasks:
//   * daily_brief          (system, status done, brief text in payload)
//   * inquiry_followup     (prashanth, queued) per aging open inquiry
//   * inventory_aging      (krishna, queued, weekly) per stale listing
//   * publish_queue_review (prashanth, queued) if distribution tasks wait
// The Mac worker / owner then act on queued tasks. This function NEVER
// publishes, messages a customer, changes a price, or spends money.
// No customer contact details are copied into payloads (table + id +
// status + age only), per the agent-queue migration note.
//
// Auth / env (set in Netlify UI, names only -- never commit values):
//   SUPABASE_URL               (or reuse NEXT_PUBLIC_SUPABASE_URL)
//   SUPABASE_SERVICE_ROLE_KEY  -- scope to the Production context ONLY.
//     next.config.ts intentionally fails preview builds that see a
//     service-role key, so do NOT set it for deploy-preview/branch-deploy.
//   DIGITALDEN_WORKER_ENABLED=0  optional kill switch (default on).
//   DIGITALDEN_CLOUD_AI_ENABLED  optional, default OFF, documented only:
//     a future free cloud-AI narration step would also need its own key
//     env (e.g. DIGITALDEN_CLOUD_AI_API_KEY). Nothing calls AI today.
// If env is missing the function logs and no-ops with HTTP 200, so a
// missing key can never break the site or spam errors.

type Row = Record<string, unknown>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

// America/Chicago calendar date (YYYY-MM-DD) for idempotency keys.
function chicagoDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(d);
}
function isoWeekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
const ageHours = (iso: unknown) =>
  typeof iso === "string" ? Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 3600000)) : null;

export default async () => {
  if (process.env.DIGITALDEN_WORKER_ENABLED === "0")
    return json({ ok: true, skipped: "DIGITALDEN_WORKER_ENABLED=0" });
  // Extra guard: never run against a preview/branch context by accident.
  const context = process.env.CONTEXT ?? "";
  if (context === "deploy-preview" || context === "branch-deploy")
    return json({ ok: true, skipped: `context ${context} (scheduled functions are production-only)` });

  const base = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")
    .replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!base || !key) {
    console.log("[daily-brief] no-op: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set (Production context).");
    return json({ ok: true, skipped: "supabase env not configured" });
  }

  const headers = {
    apikey: key,
    authorization: `Bearer ${key}`,
    "content-type": "application/json",
  };
  async function select(table: string, query: string): Promise<Row[]> {
    const res = await fetch(`${base}/rest/v1/${table}?${query}`, { headers });
    if (!res.ok) throw new Error(`${table} select ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return (await res.json()) as Row[];
  }
  // Optional tables (e.g. distribution_tasks) may not exist everywhere yet.
  async function selectOptional(table: string, query: string): Promise<Row[] | null> {
    try { return await select(table, query); }
    catch (e) { console.log(`[daily-brief] optional ${table} unavailable: ${String(e)}`); return null; }
  }

  const today = chicagoDate();
  const dayAgo = new Date(Date.now() - 24 * 3600000).toISOString();
  const fortnightAgo = new Date(Date.now() - 14 * 24 * 3600000).toISOString();

  const [openTasks, pendingResults, pickups, sells, stale, distribution] =
    await Promise.all([
      select("agent_tasks", "select=id,agent,task_type,status,created_at&status=in.(queued,running,needs_approval)&order=created_at.asc&limit=200"),
      select("agent_results", "select=id,agent,created_at&status=eq.needs_approval&limit=200"),
      selectOptional("pickup_requests", `select=id,status,created_at&status=in.(new,contacted)&created_at=lt.${dayAgo}&order=created_at.asc&limit=50`),
      selectOptional("sell_submissions", `select=id,status,created_at,brand,model&status=in.(new,reviewing)&created_at=lt.${dayAgo}&order=created_at.asc&limit=50`),
      selectOptional("products", `select=id,slug,title,price_cents,created_at&status=eq.available&is_published=eq.true&is_test=eq.false&created_at=lt.${fortnightAgo}&order=created_at.asc&limit=50`),
      selectOptional("distribution_tasks", "select=id,channel,action,status&status=eq.pending_approval&limit=100"),
    ]);

  const agingInquiries = [
    ...(pickups ?? []).map((r) => ({ table: "pickup_requests", ...r })),
    ...(sells ?? []).map((r) => ({ table: "sell_submissions", ...r })),
  ];
  const briefLines = [
    `DigitalDen daily brief ${today} (America/Chicago)`,
    `Agent queue: ${openTasks.length} open task(s), ${pendingResults.length} draft(s) awaiting approval.`,
    `Aging inquiries (>24h, open): ${agingInquiries.length}` +
      (pickups === null || sells === null ? " (an inquiry table was unavailable)" : "") + ".",
    `Published inventory older than 14 days: ${stale?.length ?? "unknown"}.`,
    distribution === null
      ? "Publish queue: distribution_tasks unavailable in this database."
      : `Publish queue: ${distribution.length} distribution task(s) pending approval.`,
    "Next actions are queued below for the Mac agents / owner. Nothing was published, messaged, repriced, or spent by this worker.",
  ];

  const tasks: Row[] = [
    {
      idempotency_key: `cloud:daily-brief:${today}`,
      agent: "system", task_type: "daily_brief", status: "done",
      created_by: "netlify:daily-brief",
      payload: {
        date: today, brief: briefLines.join("\n"),
        counts: {
          open_tasks: openTasks.length,
          awaiting_approval: pendingResults.length,
          aging_inquiries: agingInquiries.length,
          stale_inventory: stale?.length ?? null,
          publish_pending: distribution?.length ?? null,
        },
        cloud_ai_enabled: process.env.DIGITALDEN_CLOUD_AI_ENABLED === "1",
      },
    },
    ...agingInquiries.map((r) => ({
      idempotency_key: `cloud:inquiry-followup:${r.table}:${r.id}:${today}`,
      agent: "prashanth", task_type: "inquiry_followup", status: "queued",
      created_by: "netlify:daily-brief",
      payload: {
        source_table: r.table, source_id: r.id, source_status: r.status,
        age_hours: ageHours(r.created_at),
        device: [r.brand, r.model].filter(Boolean).join(" ") || null,
        instruction: "Draft a follow-up reply for owner approval. Do not contact the customer.",
      },
    })),
    ...(stale ?? []).map((p) => ({
      idempotency_key: `cloud:inventory-aging:${p.id}:${isoWeekKey()}`,
      agent: "krishna", task_type: "inventory_aging", status: "queued",
      created_by: "netlify:daily-brief",
      payload: {
        product_id: p.id, slug: p.slug, title: p.title,
        price_cents: p.price_cents, age_hours: ageHours(p.created_at),
        instruction: "Deal-check this aging listing (sold comps, keep/refresh/reprice advice). Advice only; owner approves any price change.",
      },
    })),
    ...(distribution && distribution.length > 0 ? [{
      idempotency_key: `cloud:publish-queue-review:${today}`,
      agent: "prashanth", task_type: "publish_queue_review", status: "queued",
      created_by: "netlify:daily-brief",
      payload: {
        pending: distribution.length,
        channels: [...new Set(distribution.map((d) => String(d.channel)))],
        instruction: "Review the publish queue with the owner on the Agents tab. Approval there queues the Mac worker; nothing publishes from the browser or this function.",
      },
    }] : []),
  ];

  // Idempotent insert: same-day reruns / retries are ignored, not duplicated.
  const res = await fetch(`${base}/rest/v1/agent_tasks?on_conflict=idempotency_key`, {
    method: "POST",
    headers: { ...headers, prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify(tasks),
  });
  if (!res.ok)
    return json({ ok: false, error: `agent_tasks insert ${res.status}: ${(await res.text()).slice(0, 300)}` }, 502);
  const inserted = (await res.json()) as Row[];
  console.log(`[daily-brief] ${today}: ${inserted.length}/${tasks.length} task(s) inserted (rest deduped).`);
  return json({ ok: true, date: today, attempted: tasks.length, inserted: inserted.length, brief: briefLines });
};

// 14:00 UTC daily = 9:00 AM CDT / 8:00 AM CST.
export const config = { schedule: "0 14 * * *" };
