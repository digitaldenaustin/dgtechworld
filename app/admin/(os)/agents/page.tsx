"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { TEAM_SPRITE } from "./team-sprite";

// DigitalDen 6.0 Agents tab: Prashanth (sales/marketing), Krishna
// (purchasing), Pandu (accounting). Advice/draft only -- approving here
// records the owner's decision; it never publishes, messages a customer,
// changes a price, or spends money.

type AgentTask = {
  id: string; agent: string; task_type: string; status: string;
  payload: Record<string, unknown>; attempts: number; last_error: string | null;
  created_at: string; updated_at: string;
};
type AgentResult = {
  id: string; task_id: string; agent: string; summary: string;
  result: Record<string, unknown>; needs_approval: boolean; status: string;
  approved_at: string | null; approved_by: string | null; created_at: string;
};
type SyncState = {
  device_id: string; revision: number; last_synced_at: string | null;
  last_status: string | null; updated_at: string;
};

// Exact Mac AI team tones (dist/style.css .p0/.p1/.p2)
const AGENTS: Record<string, { name: string; role: string; tag: string; icon: string; bg: string; ring: string; chip: string; pos: string; tone: string; warm: string; art: string; tool: string; toolSub: string }> = {
  prashanth: { name: "Prashanth", role: "Sales & marketing", tag: "Sales plan", icon: "📣", bg: "#fff0e3", ring: "#dc7126", chip: "#ffdfc8", pos: "0%", tone: "#ffdfc8", warm: "#faad79", art: "#dc7126", tool: "Listing builder", toolSub: "Use confirmed product details" },
  krishna: { name: "Krishna", role: "Purchasing", tag: "Inspect device", icon: "🎧", bg: "#eaf2ff", ring: "#497bdd", chip: "#d7e6ff", pos: "50%", tone: "#d7e6ff", warm: "#94baff", art: "#497bdd", tool: "Deal calculator", toolSub: "Check profit and set an offer limit" },
  pandu: { name: "Pandu", role: "Operations & finance", tag: "Daily report", icon: "🧮", bg: "#e6f8f1", ring: "#178e79", chip: "#c9eee5", pos: "100%", tone: "#c9eee5", warm: "#81d4c0", art: "#178e79", tool: "Profit calculator", toolSub: "Reconcile sales, cash and stock" },
  system: { name: "System", role: "Sync & housekeeping", tag: "", icon: "⚙️", bg: "#f3f4f6", ring: "#6b7280", chip: "#e5e7eb", pos: "0%", tone: "#e5e7eb", warm: "#d1d5db", art: "#6b7280", tool: "", toolSub: "" },
};
const FILTERS = ["all", "needs_approval", "queued", "running", "done", "failed"] as const;
const label = (s: string) => s.replaceAll("_", " ");
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago" }) : "—";
function draftText(r: Record<string, unknown>): string {
  for (const k of ["draft", "text", "message", "advice", "reply"])
    if (typeof r[k] === "string" && r[k]) return r[k] as string;
  return Object.keys(r).length ? JSON.stringify(r, null, 2) : "";
}

export default function AgentsPage() {
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [results, setResults] = useState<AgentResult[]>([]);
  const [sync, setSync] = useState<SyncState[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [msg, setMsg] = useState("Loading agent queue…");
  const [busy, setBusy] = useState<string | null>(null);
  const [chatAgent, setChatAgent] = useState("prashanth");
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [upName, setUpName] = useState(""); const [upPrice, setUpPrice] = useState("");
  const [upFile, setUpFile] = useState<File | null>(null); const [upBusy, setUpBusy] = useState(false);
  const [upStatus, setUpStatus] = useState("");
  const submitUpload = async () => {
    if (!upName.trim() || !(Number(upPrice) > 0) || upBusy) return;
    const sb = supabaseConfigured() ? createClient() : null; if (!sb) { setUpStatus("Supabase not configured."); return; }
    setUpBusy(true); setUpStatus("Uploading photo…");
    let photoUrl: string | null = null; let photoStatus = "no photo attached";
    if (upFile) {
      photoStatus = "photo upload failed — no public storage bucket available yet";
      for (const bucket of ["product-images", "products", "inventory", "public"]) {
        const path = `listings/${crypto.randomUUID()}-${upFile.name.replace(/[^a-zA-Z0-9.]/g, "-")}`;
        const { error } = await sb.storage.from(bucket).upload(path, upFile);
        if (!error) { photoUrl = sb.storage.from(bucket).getPublicUrl(path).data.publicUrl; photoStatus = `photo stored in ${bucket}`; break; }
      }
    }
    const { data: auth } = await sb.auth.getUser();
    const { error } = await sb.from("agent_tasks" as never).insert({
      idempotency_key: `publish:${crypto.randomUUID()}`, agent: "prashanth",
      task_type: "publish-listing", status: "needs_approval",
      payload: { device: { name: upName.trim() }, price: Number(upPrice), firm: true, cashOnly: true,
        channels: ["facebook", "instagram", "website"], photos: photoUrl ? [{ url: photoUrl }] : [],
        photoStatus, source: "admin-upload" },
      created_by: auth.user?.email ?? "admin",
    } as never);
    setUpBusy(false);
    if (error) { setUpStatus(`Could not create publish task: ${error.message}`); return; }
    setUpStatus(photoUrl ? "✅ Sent to Prashanth. Approve it in Publish queue below — Mac posts it."
      : `⚠️ Task created for Prashanth, but ${photoStatus}. Facebook can post text; Instagram needs the public photo link.`);
    setUpName(""); setUpPrice(""); setUpFile(null); load();
  };
  const chatTasks = tasks.filter((t) => t.task_type === "chat");
  const sendChat = async () => {
    const q = question.trim(); if (!q || sending) return;
    const sb = supabaseConfigured() ? createClient() : null; if (!sb) return;
    setSending(true);
    const { data: auth } = await sb.auth.getUser();
    const { error } = await sb.from("agent_tasks" as never).insert({
      idempotency_key: `chat:${crypto.randomUUID()}`, agent: chatAgent,
      task_type: "chat", status: "queued",
      payload: { question: q, source: "admin-chat" },
      created_by: auth.user?.email ?? "admin",
    } as never);
    setSending(false);
    if (error) { setMsg(`Could not send: ${error.message}`); return; }
    setQuestion(""); setMsg("Sent. Your Mac agent answers in a few seconds — keep Mac awake.");
    load();
  };
  useEffect(() => {
    if (!chatTasks.some((t) => t.status === "queued" || t.status === "running")) return;
    const id = setInterval(load, 4000); return () => clearInterval(id);
  });

  const load = useCallback(async () => {
    const sb = supabaseConfigured() ? createClient() : null;
    if (!sb) { setMsg("Supabase not configured — agent queue unavailable."); return; }
    const [t, r, s] = await Promise.all([
      sb.from("agent_tasks" as never)
        .select("id,agent,task_type,status,payload,attempts,last_error,created_at,updated_at")
        .order("created_at", { ascending: false }).limit(100),
      sb.from("agent_results" as never)
        .select("id,task_id,agent,summary,result,needs_approval,status,approved_at,approved_by,created_at")
        .order("created_at", { ascending: false }).limit(100),
      sb.from("sync_state" as never)
        .select("device_id,revision,last_synced_at,last_status,updated_at")
        .order("updated_at", { ascending: false }),
    ]);
    const err = t.error ?? r.error ?? s.error;
    if (err) {
      const missing = err.code === "PGRST205" || err.code === "42P01" ||
        /schema cache|does not exist/i.test(err.message);
      setMsg(missing
        ? `Agent tables not found in the database this deploy points at (${err.code ?? "error"}: ${err.message}). ` +
          "Deploy previews use the development Supabase project by design, so apply migration " +
          "20261227170000_digitalden6_agents.sql there to test preview; production uses dgtechworld-prod. " +
          "Nothing is lost; the Mac app queues tasks locally until sync is on."
        : `Agent queue could not load (${err.code ?? "error"}: ${err.message}). ` +
          "Check you are signed in as the admin; row-level security only allows the allowlisted owner.");
      return;
    }
    setTasks((t.data ?? []) as unknown as AgentTask[]);
    setResults((r.data ?? []) as unknown as AgentResult[]);
    if (!s.error) setSync((s.data ?? []) as unknown as SyncState[]);
    setMsg("Queue saved in Supabase. Agents draft; you approve. Nothing publishes, messages, or changes prices from here.");
  }, []);
  useEffect(() => { load(); }, [load]);

  const resultByTask = useMemo(() => {
    const m = new Map<string, AgentResult>();
    results.forEach((r) => m.set(r.task_id, r));
    return m;
  }, [results]);
  const shown = useMemo(() => tasks.filter((t) => {
    if (filter === "all") return true;
    const r = resultByTask.get(t.id);
    return t.status === filter || (filter === "needs_approval" && r?.status === "needs_approval");
  }), [tasks, filter, resultByTask]);
  const pending = results.filter((r) => r.status === "needs_approval").length;

  // Publish queue: publish-* / publish_* agent tasks awaiting a decision.
  // Approving only queues the task for the Mac worker (status queued +
  // payload flag); the browser never publishes anything itself.
  const publishQueue = tasks.filter((t) => /^publish[-_]/.test(t.task_type));
  const followups = tasks.filter((t) =>
    t.task_type === "inquiry_followup" || t.task_type === "inquiry-follow-up");

  const approvePublish = async (t: AgentTask) => {
    const sb = supabaseConfigured() ? createClient() : null;
    if (!sb) return;
    setBusy(t.id);
    const { data: auth } = await sb.auth.getUser();
    const payload = { ...t.payload, approved_to_publish: true,
      approved_at: new Date().toISOString(), approved_by: auth.user?.email ?? "admin",
      executor: "mac" };
    const { error } = await sb.from("agent_tasks" as never)
      .update({ status: "queued", payload } as never).eq("id", t.id);
    setBusy(null);
    if (error) { setMsg(`Could not approve publish: ${error.message}`); return; }
    setTasks((prev) => prev.map((x) => x.id === t.id ? { ...x, status: "queued", payload } : x));
    setMsg("Approved to publish. Queued for your Mac worker — nothing was posted from this phone/browser.");
  };
  const rejectPublish = async (t: AgentTask) => {
    const sb = supabaseConfigured() ? createClient() : null;
    if (!sb) return;
    setBusy(t.id);
    const { error } = await sb.from("agent_tasks" as never)
      .update({ status: "cancelled" } as never).eq("id", t.id);
    setBusy(null);
    if (error) { setMsg(`Could not reject publish: ${error.message}`); return; }
    setTasks((prev) => prev.map((x) => x.id === t.id ? { ...x, status: "cancelled" } : x));
    setMsg("Publish task cancelled. It will not be posted.");
  };

  const decide = async (r: AgentResult, status: "approved" | "rejected") => {
    const sb = supabaseConfigured() ? createClient() : null;
    if (!sb) return;
    setBusy(r.id);
    const { data: auth } = await sb.auth.getUser();
    const patch = {
      status,
      needs_approval: false,
      approved_at: status === "approved" ? new Date().toISOString() : null,
      approved_by: auth.user?.email ?? "admin",
    };
    const { error } = await sb.from("agent_results" as never)
      .update(patch as never).eq("id", r.id);
    setBusy(null);
    if (error) { setMsg(`Could not save decision: ${error.message}`); return; }
    setResults((prev) => prev.map((x) => x.id === r.id ? { ...x, ...patch } : x));
    setMsg(status === "approved"
      ? "Approved. This records your decision only — posting/contacting still happens through the normal approved flows."
      : "Rejected. The draft will not be used.");
  };

  return <div className="grid gap-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-3xl font-extrabold tracking-tight">AI team</h1>
      <p className="muted mt-1 text-sm">Prashanth sells, Krishna buys smart, Pandu watches the money. You approve — nothing publishes without you.</p></div>
      <span className="chip">● 4B Instruct on your Mac</span>
    </div>
    <section className="overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-7"
      style={{ background: "linear-gradient(120deg,#0b1e5b,#123a9e 55%,#2563eb)" }}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">Team review</p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Your three AI employees</h2>
      <p className="mt-2 max-w-2xl text-sm text-blue-100">Drafting on your Mac with local Qwen. Review together, approve, then Prashanth publishes.</p>
      <p className="mt-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{msg}</p>
    </section>

    <section aria-label="Your assistants">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold tracking-tight">Your assistants</h2>
      <span className="text-sm font-semibold text-blue-700">Team instructions</span></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {["prashanth","krishna","pandu"].map((a) => { const A = AGENTS[a]; const active = chatAgent === a; return (
          <article key={a} className="overflow-hidden rounded-3xl bg-white shadow-md transition hover:-translate-y-0.5 hover:shadow-xl"
            style={{ outline: active ? `3px solid ${A.ring}` : "1px solid #e5e7eb" }}>
            <button onClick={() => setChatAgent(a)} aria-pressed={active} aria-label={`Chat with ${A.name}`}
              className="relative block h-44 w-full overflow-hidden text-left"
              style={{ background: `radial-gradient(ellipse at 50% 100%, ${A.warm} -20%, transparent 66%), linear-gradient(120deg, ${A.bg} 0%, ${A.tone} 96%)` }}>
              <span aria-hidden className="absolute inset-0 opacity-20" style={{ backgroundImage: `radial-gradient(${A.art} .75px, transparent 1px)`, backgroundSize: "14px 14px" }} />
              <span aria-hidden className="absolute bottom-0 left-1/2 block aspect-square h-[104%] -translate-x-1/2"
                style={{ backgroundImage: `url(${TEAM_SPRITE})`, backgroundPosition: `${A.pos} 0`, backgroundRepeat: "no-repeat", backgroundSize: "300% 100%" }} />
            </button>
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold">{A.name}</h3>
                <span className="flex gap-2">
                  <button onClick={() => setChatAgent(a)} className="min-h-9 rounded-lg border px-3 text-sm font-semibold">{active ? "Chatting" : "💬 Chat"}</button>
                  <button onClick={() => setChatAgent(a)} aria-label={`Assign to ${A.name}`} className="min-h-9 w-9 rounded-lg border font-bold">+</button>
                </span>
              </div>
              <p className="muted text-sm">{A.role}</p>
              <p className="mt-3 border-t pt-3 text-sm font-semibold" style={{ color: A.art }}>{A.tag} ›</p>
            </div>
          </article>); })}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {["prashanth","krishna","pandu"].map((a) => { const A = AGENTS[a]; return (
          <button key={a} onClick={() => setChatAgent(a)} className="card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
            <span className="font-bold" style={{ color: A.art }}>{A.tool} ›</span>
            <span className="muted mt-1 block text-sm">{A.toolSub}</span>
          </button>); })}
      </div>
    </section>

    <section className="card p-4 sm:p-5" style={{ borderTop: "4px solid #dc7126" }}>
      <h2 className="text-lg font-bold">📸 Add item — Prashanth publishes everywhere</h2>
      <p className="muted mt-1 text-sm">Upload photo, name and firm price. This creates a publish task for Prashanth;
        approve it in the Publish queue below and your Mac posts it. Nothing goes live from this form alone.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <input className="input min-h-11" value={upName} onChange={(e) => setUpName(e.target.value)}
          placeholder="Item name (e.g. iPhone 16 Pro Max)" aria-label="Item name" />
        <input className="input min-h-11" value={upPrice} onChange={(e) => setUpPrice(e.target.value)}
          placeholder="Firm price $" inputMode="decimal" aria-label="Firm price" />
        <input className="input min-h-11" type="file" accept="image/*" aria-label="Item photo"
          onChange={(e) => setUpFile(e.target.files?.[0] ?? null)} />
      </div>
      <button className="btn mt-3 min-h-11" disabled={upBusy || !upName.trim() || !(Number(upPrice) > 0)} onClick={submitUpload}>
        {upBusy ? "Sending to Prashanth…" : "Send to Prashanth"}</button>
      {upStatus ? <p className="mt-2 text-sm font-semibold">{upStatus}</p> : null}
    </section>

    <section className="card p-4 sm:p-5" style={{ borderTop: `4px solid ${AGENTS[chatAgent].ring}` }}>
      <h2 className="text-lg font-bold">Chat with {AGENTS[chatAgent].name}</h2>
      <p className="muted mt-1 text-sm">One admin for everything. Answers come from Qwen on your Mac — keep it awake.
        Advice only; nothing publishes or spends.</p>
      <div className="mt-3 grid gap-3">
        {chatTasks.slice().reverse().map((t) => {
          const r = resultByTask.get(t.id);
          const answer = r ? draftText(r.result ?? {}) || r.summary : "";
          return <div key={t.id} className="grid gap-1">
            <p><strong>You → {AGENTS[t.agent]?.name ?? t.agent}:</strong> {String(t.payload?.question ?? "")}</p>
            {answer ? <p className="muted whitespace-pre-wrap">{answer}</p>
              : <p className="muted text-sm">{t.status === "failed" ? `Failed: ${t.last_error ?? "Mac offline?"}` : "Waiting for Mac…"}</p>}
          </div>;
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <input className="input min-h-11 flex-1" value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") sendChat(); }}
          placeholder={`Ask ${AGENTS[chatAgent].name}…`} aria-label="Ask agent" />
        <button className="btn min-h-11" disabled={sending || !question.trim()} onClick={sendChat}>
          {sending ? "Sending…" : "Send"}</button>
      </div>
    </section>

    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Mac sync</h2>
        <span className="chip">{pending} awaiting approval</span>
      </div>
      {sync.length === 0
        ? <p className="muted mt-2 text-sm">No Mac has synced yet. Start DigitalDen 6.0 on your Mac and enable sync;
            tasks and drafts will appear here. Until then this tab stays empty — that is expected.</p>
        : <ul className="mt-2 grid gap-1 text-sm">
            {sync.map((s) => <li key={s.device_id} className="flex flex-wrap justify-between gap-2">
              <span>{s.device_id} · rev {s.revision}</span>
              <span className="muted">{label(s.last_status ?? "unknown")} · {when(s.last_synced_at)}</span>
            </li>)}
          </ul>}
      <button className="btn btn-ghost btn-sm mt-3 min-h-11" onClick={load}>Refresh</button>
    </section>

    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Publish queue</h2>
        <span className="chip">{publishQueue.filter((t) => t.status === "needs_approval").length} to approve</span>
      </div>
      <p className="muted mt-1 text-sm">Approve-to-publish queues the task for your Mac worker to post.
        Nothing publishes from this phone/browser.</p>
      {publishQueue.length === 0
        ? <p className="muted mt-2 text-sm">No publish tasks queued. When Prashanth drafts a listing post
            (task type publish-…), it will appear here for your approval.</p>
        : <ul className="mt-3 grid gap-3">
            {publishQueue.map((t) => {
              const r = resultByTask.get(t.id);
              const draft = r ? draftText(r.result ?? {}) : draftText(t.payload ?? {});
              const approved = t.payload?.approved_to_publish === true;
              return <li key={t.id} className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{label(t.task_type)}</span>
                  <span className="chip">{approved && t.status === "queued" ? "approved · waiting for Mac" : label(t.status)}</span>
                </div>
                <p className="muted text-sm">{when(t.created_at)}</p>
                {draft && <pre className="muted whitespace-pre-wrap text-sm">{draft}</pre>}
                {t.status === "needs_approval" && <div className="flex flex-wrap gap-2">
                  <button className="btn min-h-11 flex-1 sm:flex-none" disabled={busy === t.id}
                    onClick={() => approvePublish(t)}>Approve to publish</button>
                  <button className="btn btn-ghost min-h-11 flex-1 sm:flex-none" disabled={busy === t.id}
                    onClick={() => rejectPublish(t)}>Reject</button>
                </div>}
              </li>;
            })}
          </ul>}
    </section>

    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Inquiry follow-up drafts</h2>
        <span className="chip">{followups.length}</span>
      </div>
      {followups.length === 0
        ? <p className="muted mt-2 text-sm">No follow-up drafts yet. The daily cloud worker queues
            aging pickup/sell inquiries for Prashanth; drafts land here for approval before any
            customer is contacted.</p>
        : <ul className="mt-3 grid gap-3">
            {followups.map((t) => {
              const r = resultByTask.get(t.id);
              const draft = r ? draftText(r.result ?? {}) : "";
              return <li key={t.id} className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{String(t.payload?.device ?? label(t.task_type))}</span>
                  <span className="chip">{r ? label(r.status) : label(t.status)}</span>
                </div>
                <p className="muted text-sm">{String(t.payload?.source_table ?? "")} · {when(t.created_at)}
                  {typeof t.payload?.age_hours === "number" ? ` · waiting ${t.payload.age_hours}h` : ""}</p>
                {r?.summary && <p>{r.summary}</p>}
                {draft && <pre className="muted whitespace-pre-wrap text-sm">{draft}</pre>}
                {!r && <p className="muted text-sm">Waiting for Prashanth on the Mac to draft this reply.</p>}
                {r?.status === "needs_approval" && <div className="flex flex-wrap gap-2">
                  <button className="btn min-h-11 flex-1 sm:flex-none" disabled={busy === r.id}
                    onClick={() => decide(r, "approved")}>Approve draft</button>
                  <button className="btn btn-ghost min-h-11 flex-1 sm:flex-none" disabled={busy === r.id}
                    onClick={() => decide(r, "rejected")}>Reject</button>
                </div>}
              </li>;
            })}
          </ul>}
    </section>

    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
      {FILTERS.map((f) => (
        <button key={f} onClick={() => setFilter(f)}
          className={`btn btn-sm min-h-11 ${filter === f ? "" : "btn-ghost"}`}>{label(f)}</button>))}
    </div>

    {shown.length === 0 && <section className="card p-4 sm:p-5">
      <h2 className="text-lg font-bold">No agent tasks{filter !== "all" ? ` (${label(filter)})` : ""} yet</h2>
      <p className="muted mt-1 text-sm">Your Mac app queues work for Prashanth, Krishna and Pandu and syncs drafts here
        for approval. Ask an agent something on the Mac, or wait for the daily briefs — new drafts land in this list.</p>
    </section>}

    {shown.map((t) => {
      const r = resultByTask.get(t.id);
      const a = AGENTS[t.agent] ?? { name: t.agent, role: "" };
      const draft = r ? draftText(r.result ?? {}) : "";
      return <section key={t.id} className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">{a.name} — {label(t.task_type)}</h2>
            <p className="muted text-sm">{a.role} · {when(t.created_at)}{t.attempts ? ` · tries ${t.attempts}` : ""}</p>
          </div>
          <span className="chip">{r && r.status !== "needs_approval" ? label(r.status) : label(t.status)}</span>
        </div>
        {t.last_error && <p className="mt-2 text-sm text-red-600">{t.last_error}</p>}
        {r ? <>
          {r.summary && <p className="mt-3">{r.summary}</p>}
          {draft && <pre className="muted mt-2 whitespace-pre-wrap text-sm">{draft}</pre>}
          {r.status === "needs_approval"
            ? <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn min-h-11 flex-1 sm:flex-none" disabled={busy === r.id}
                  onClick={() => decide(r, "approved")}>Approve draft</button>
                <button className="btn btn-ghost min-h-11 flex-1 sm:flex-none" disabled={busy === r.id}
                  onClick={() => decide(r, "rejected")}>Reject</button>
              </div>
            : <p className="muted mt-3 text-sm">{label(r.status)}
                {r.approved_by ? ` by ${r.approved_by}` : ""}{r.approved_at ? ` · ${when(r.approved_at)}` : ""}</p>}
        </> : <p className="muted mt-3 text-sm">Waiting for the Mac agent to finish this task.</p>}
      </section>;
    })}
  </div>;
}
