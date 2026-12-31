"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/buyback";

type Source = { source: string; visits: number; quotes: number; texts: number; calls: number };
type Event = { id: string; created_at: string; kind: string; summary: string; source: string };
type Kept = { id: string; email: string; model: string; answers: { size?: string }; low_cents: number; high_cents: number; expires_at: string; remind: boolean };
const KINDS: Record<string, string> = { quote: "Finished a quote", text: "Tapped text", call: "Tapped call", email: "Tapped email", social: "Tapped social" };
const NAMES: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube", offerup: "OfferUp", direct: "Typed it in or unknown" };
const nice = (s: string) => NAMES[s] ?? s.charAt(0).toUpperCase() + s.slice(1);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric" });
const WHEN: Record<number, string> = { 1: "in the last 24 hours", 7: "in the last 7 days", 30: "in the last 30 days" };
export default function TrafficPage() {
  const [now] = useState(() => Date.now());
  const [days, setDays] = useState(7), [turn, setTurn] = useState(0);
  const [rows, setRows] = useState<Source[]>([]), [events, setEvents] = useState<Event[]>([]), [kept, setKept] = useState<Kept[]>([]), [seen, setSeen] = useState<string[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let live = true;
    void (async () => {
      const sb = db(), from = new Date(now - days * 864e5).toISOString();
      const [a, b, c, v] = await Promise.all([
        sb?.rpc("traffic_summary", { p_days: days }),
        sb?.from("site_events").select("id,created_at,kind,summary,source").neq("kind", "visit").gte("created_at", from).order("created_at", { ascending: false }).limit(40),
        sb?.from("saved_quotes").select("id,email,model,answers,low_cents,high_cents,expires_at,remind").order("created_at", { ascending: false }).limit(20),
        sb?.from("site_events").select("created_at").eq("kind", "visit").gte("created_at", from).limit(1000),
      ]);
      if (!live) return;
      if (!a || !b || !c || !v || a.error || b.error || c.error || v.error) return setState("error");
      setRows(a.data as Source[]); setEvents(b.data as Event[]); setKept(c.data as Kept[]); setSeen((v.data as { created_at: string }[]).map((x) => x.created_at)); setState("ready");
    })();
    return () => { live = false; };
  }, [days, now, turn]);
  const sum = (f: (r: Source) => number) => rows.reduce((t, r) => t + f(r), 0);
  const visits = sum((r) => r.visits), quotes = sum((r) => r.quotes), contacts = sum((r) => r.texts + r.calls), top = Math.max(1, ...rows.map((r) => r.visits));
  const cols = days === 7 && seen.length < 1000 ? Array.from({ length: 7 }, (_, i) => { const d = day(new Date(now - (6 - i) * 864e5).toISOString()); return [d, seen.filter((x) => day(x) === d).length] as const; }) : null;
  const high = Math.max(1, ...(cols ?? []).map((c) => c[1])), big = Math.max(1, visits, quotes, contacts);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-bold tracking-tight">{state === "ready" ? `${visits} visit${visits === 1 ? "" : "s"} ${WHEN[days]}` : "Traffic"}</h1><p className="muted mt-1">Who comes to the website, where from, and what they do.</p></div>
        <label className="grid gap-1 text-sm font-semibold">Period<select className="input" value={days} onChange={(e) => { setState("loading"); setDays(+e.target.value); }}><option value={1}>Last 24 hours</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></label>
      </div>
      {state === "loading" && <p className="muted" role="status">Loading traffic…</p>}
      {state === "error" && <div role="alert" className="card grid gap-3 p-5"><p>Traffic didn’t load.</p><button className="btn w-fit" onClick={() => { setState("loading"); setTurn((t) => t + 1); }}>Try again</button></div>}
      {state === "ready" && <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <section className="card grid gap-3 p-5"><h2 className="text-lg font-bold">From visit to contact</h2>{([["Visited", visits], ["Finished a quote", quotes], ["Texted or called", contacts]] as const).map(([n, x]) => (
            <div key={n} className="grid grid-cols-[8.5em_minmax(0,1fr)_2.5em] items-center gap-3"><span>{n}</span><span className="h-6"><span className="block h-full rounded-md bg-[var(--brand)]" style={{ width: x ? `${Math.max(2, (x / big) * 100)}%` : 0 }} /></span><b className="text-right tabular-nums">{x}</b></div>))}</section>
          <section className="card p-5"><h2 className="text-lg font-bold">Where they came from</h2>
            <table className="mt-2 w-full text-right tabular-nums [&_td]:border-t [&_td]:border-[var(--line)] [&_td]:py-2.5 [&_th]:py-2 [&_th]:text-sm">
              <thead><tr><th className="text-left">Source</th><th>Visits</th><th>Quotes</th><th>Contacts</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.source}><td className="w-[46%] text-left font-semibold">{nice(r.source)}<span className="mt-1 block h-1.5 rounded bg-amber-500" style={{ width: `${(r.visits / top) * 100}%` }} /></td><td>{r.visits}</td><td>{r.quotes}</td><td>{r.texts + r.calls}</td></tr>)}
                {!rows.length && <tr><td colSpan={4} className="!text-left">No visits in this period yet.</td></tr>}</tbody></table></section>
        </div>
        <div className="grid gap-6">
          {cols && visits > 0 && <section className="card p-5"><h2 className="text-lg font-bold">Visits each day</h2><div className="mt-3 grid grid-cols-7 items-end gap-1.5 text-center text-xs">{cols.map(([d, n]) => <div key={d}><span>{n}</span><span className="my-1 block rounded-t-md bg-[var(--brand)]" style={{ height: n ? Math.max(3, (n / high) * 110) : 1 }} /><span className="muted">{d}</span></div>)}</div></section>}
          <section className="card p-5"><h2 className="text-lg font-bold">Latest activity</h2><ul>{events.map((e) => <li key={e.id} className="border-b border-[var(--line)] py-2.5 [overflow-wrap:anywhere] last:border-0"><b className="block">{KINDS[e.kind] ?? e.kind}</b><span className="block text-sm">{e.summary}</span><span className="muted text-sm">{new Date(e.created_at).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}, {nice(e.source)}</span></li>)}</ul>{!events.length && <p className="muted mt-2">Nothing yet.</p>}</section>
          <section className="card p-5"><h2 className="text-lg font-bold">Saved quotes</h2><ul>{kept.map((q) => <li key={q.id} className="border-b border-[var(--line)] py-2.5 [overflow-wrap:anywhere] last:border-0"><b className="block">{q.model} {q.answers?.size}, ${q.low_cents / 100}–${q.high_cents / 100}</b><span className="muted text-sm">{q.email}, {Date.parse(q.expires_at) > now ? "good through" : "ended"} {day(new Date(Date.parse(q.expires_at) - 60000).toISOString())}{q.remind ? ", asked for a reminder" : ""}</span></li>)}</ul>{!kept.length && <p className="muted mt-2">No one has saved a quote yet.</p>}</section>
        </div>
      </div>}
    </div>
  );
}
