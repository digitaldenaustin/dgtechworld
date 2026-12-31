"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Field, Modal, Problem, usd, useDesk } from "@/components/desk/Desk";
import { db } from "@/lib/buyback";
import { amount } from "@/lib/speech";
import { match } from "@/lib/trade";
import { newestFirst } from "@/lib/usePrices";
import { offerFrom } from "@/lib/offer";

type Row = { id: string; category: string; model: string; low_cents: number | null; high_cents: number | null; enabled: boolean; revision: number; updated_at: string };
export default function PricesPage() {
  const { say } = useDesk();
  const [rows, setRows] = useState<Row[]>([]), [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [find, setFind] = useState(""), [more, setMore] = useState(false), [open, setOpen] = useState<Row | null>(null);
  const load = useCallback(async () => {
    const r = await db()?.from("trade_catalog").select("id,category,model,low_cents,high_cents,enabled,revision,updated_at").order("model");
    if (!r || r.error) return setState("error");
    setRows((r.data as Row[]).sort((a, b) => Number(b.category === "iPhones") - Number(a.category === "iPhones") || a.category.localeCompare(b.category) || newestFirst(a, b)));
    setState("ready");
  }, []);
  useEffect(() => { void (async () => { await load(); })(); }, [load]);
  const priced = rows.filter((r) => r.enabled && r.low_cents != null), list = find.trim() ? rows.filter((r) => match(`${r.category} ${r.model}`, find)) : priced;
  const shown = list.slice(0, more ? 400 : 12);
  return (
    <div className="grid max-w-3xl gap-5">
      <div><h1 className="text-3xl font-bold tracking-tight">Quote prices</h1><p className="muted mt-1">What the website offers people selling a device in good condition. Cracked or faulty ones never get an online price.</p></div>
      <input type="search" className="input" aria-label="Find a device" placeholder="Find any device" value={find} onChange={(e) => { setFind(e.target.value); setMore(false); }} />
      {state === "loading" && <p className="muted" role="status">Loading prices…</p>}
      {state === "error" && <div className="card grid gap-3 p-5" role="alert"><p>Prices didn’t load.</p><button className="btn w-fit" onClick={() => void load()}>Try again</button></div>}
      {state === "ready" && <section className="card px-5 py-2">
        <h2 className="pt-3 text-lg font-bold">{find.trim() ? `${list.length} found` : `${priced.length} devices with a live price`}</h2>
        <ul>{shown.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-3 last:border-0">
          <span className="min-w-0"><b className="block">{r.model}</b><span className="muted text-sm">{r.category}, changed {new Date(r.updated_at).toLocaleDateString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric" })}</span></span>
          <span className="flex shrink-0 items-center gap-3"><b className="whitespace-nowrap">{!r.enabled ? "Hidden" : r.low_cents == null ? "You decide" : `${usd(r.low_cents)}–${usd(r.high_cents!)}`}</b><button className="btn-ghost btn-sm" aria-label={`Edit ${r.model}`} onClick={() => setOpen(r)}>Edit</button></span></li>)}</ul>
        {!list.length && <p className="muted py-3">No device matches that.</p>}
        {list.length > shown.length && <button className="btn-ghost my-3 w-full" onClick={() => setMore(true)}>Show all {list.length}</button>}
      </section>}
      <Link className="w-fit underline" href="/admin/pricing">Add a device or hide one</Link>
      {open && <Edit row={open} close={() => setOpen(null)} saved={(r) => { setRows((l) => l.map((x) => (x.id === r.id ? r : x))); setOpen(null); say("Saved. The website shows it now."); }} stale={load} />}
    </div>
  );
}
const show = (c: number | null) => (c == null ? "" : String(c / 100));
function Edit({ row, close, saved, stale }: { row: Row; close: () => void; saved: (r: Row) => void; stale: () => Promise<void> }) {
  const [lo, setLo] = useState(show(row.low_cents)), [hi, setHi] = useState(show(row.high_cents)), [avg, setAvg] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [sure, setSure] = useState(false), [lost, setLost] = useState(false);
  const a = amount(avg), offer = a && !Number.isNaN(a) ? offerFrom(a) : null;
  const change = (f: (v: string) => void) => (v: string) => { f(v); setSure(false); setError(""); };
  const save = async () => {
    const l = amount(lo), h = amount(hi);
    if ((l == null) !== (h == null) || Number.isNaN(l) || Number.isNaN(h) || l === 0 || (l != null && h! < l)) return setError("Type two amounts, lowest first. Leave both empty to decide each one yourself.");
    if (row.high_cents && h && !sure && (h > row.high_cents * 1.3 || h < row.high_cents * 0.7)) { setSure(true); return setError(`That is a big change from ${usd(row.low_cents!)}–${usd(row.high_cents)}. Tap Save again if it is right.`); }
    setBusy(true);
    try {
      const r = await db()!.from("trade_catalog").update({ low_cents: l, high_cents: h }).eq("id", row.id).eq("revision", row.revision).select("id,category,model,low_cents,high_cents,enabled,revision,updated_at");
      if (r.error) throw r.error;
      if (r.data.length) return saved(r.data[0] as Row);
      setLost(true); setError("Someone changed this price while you had it open. Close this to see the latest.");
      await stale();
    } catch { setError("It wasn’t saved. Check your connection and try again."); } finally { setBusy(false); }
  };
  return (
    <Modal title={row.model} close={close} busy={busy}>
      <div className="grid grid-cols-2 gap-3"><Field label="Lowest offer"><input className="input" inputMode="decimal" placeholder="$" value={lo} onChange={(e) => change(setLo)(e.target.value)} /></Field><Field label="Highest offer"><input className="input" inputMode="decimal" placeholder="$" value={hi} onChange={(e) => change(setHi)(e.target.value)} /></Field></div>
      <section className="grid gap-3 rounded-2xl bg-[var(--surface-2)] p-4">
        <h3 className="font-bold">Check it against the market</h3>
        <p className="muted text-sm">Look up what used ones really sell for, type the average, and your rule works out the offer. It keeps at least $60 profit and $15 for costs.</p>
        <a className="w-fit font-semibold text-[var(--brand)] underline" href={`https://www.google.com/search?q=${encodeURIComponent(`Swappa ${row.model} average sold price used`)}`} target="_blank" rel="noreferrer">Look up {row.model}</a>
        <Field label="Average sold price"><input className="input" inputMode="decimal" placeholder="$" value={avg} onChange={(e) => setAvg(e.target.value)} /></Field>
        {offer ? <div className="flex flex-wrap items-center justify-between gap-3"><b>Your rule says {usd(offer[0])}–{usd(offer[1])}</b><button className="btn-ghost btn-sm" onClick={() => { change(setLo)(show(offer[0])); setHi(show(offer[1])); }}>Use this</button></div> : a ? <p className="text-sm font-semibold">That is too low to leave a profit, so it’s better to decide each one yourself.</p> : null}
      </section>
      <Problem>{error}</Problem>
      <button className="btn" disabled={busy || lost} onClick={() => void save()}>{busy ? "Saving…" : "Save"}</button>
    </Modal>
  );
}
