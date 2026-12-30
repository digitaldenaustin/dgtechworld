"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/buyback";
type Row = { source: string; visits: number; quotes: number; texts: number; calls: number };
type Event = { id: string; created_at: string; kind: string; summary: string; source: string };
const KINDS: Record<string, string> = { quote: "Finished a quote", text: "Tapped text", call: "Tapped call", email: "Tapped email", social: "Tapped social" };
const nice = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export default function TrafficPage() {
  const [days, setDays] = useState(7);
  const [rows, setRows] = useState<Row[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let live = true;
    (async () => {
      const sb = db();
      const [summary, recent] = await Promise.all([
        sb?.rpc("traffic_summary", { p_days: days }),
        sb?.from("site_events").select("id,created_at,kind,summary,source").neq("kind", "visit").order("created_at", { ascending: false }).limit(50),
      ]);
      if (!live) return;
      if (!summary || summary.error || !recent || recent.error) return setState("error");
      setRows(summary.data as Row[]);
      setEvents(recent.data as Event[]);
      setState("ready");
    })();
    return () => {
      live = false;
    };
  }, [days]);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Where customers come from</h1>
          <p className="muted mt-1">Which social page or search brings people who ask for a quote and contact you.</p>
        </div>
        <label className="grid gap-1 text-sm font-semibold">
          Period
          <select className="input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={1}>Last 24 hours</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </label>
      </div>
      {state === "error" && <p role="alert">Traffic could not load. Refresh to try again.</p>}
      <section className="card overflow-x-auto p-4">
        <table className="w-full text-right tabular-nums [&_td]:border-t [&_td]:border-[var(--line)] [&_td]:p-2.5 [&_th]:p-2.5">
          <thead><tr><th className="text-left">Source</th><th>Visits</th><th>Quotes</th><th>Texts</th><th>Calls</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.source}><td className="text-left font-semibold">{nice(r.source)}</td><td>{r.visits}</td><td>{r.quotes}</td><td>{r.texts}</td><td>{r.calls}</td></tr>
            ))}
            {state === "ready" && !rows.length && <tr><td colSpan={5} className="!text-left">No visits recorded in this period yet.</td></tr>}
          </tbody>
        </table>
      </section>
      <section className="card p-4">
        <h2 className="text-lg font-bold">Latest activity</h2>
        <ul className="mt-2">
          {events.map((e) => (
            <li key={e.id} className="border-t border-[var(--line)] py-2.5">
              <span className="faint text-sm">{new Date(e.created_at).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · {nice(e.source)}</span>
              <span className="block"><strong>{KINDS[e.kind] ?? e.kind}</strong> · {e.summary}</span>
            </li>
          ))}
          {state === "ready" && !events.length && <li className="muted">Nothing yet.</li>}
        </ul>
      </section>
    </div>
  );
}
