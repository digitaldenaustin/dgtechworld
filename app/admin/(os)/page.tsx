"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { MessageCard } from "@/components/desk/MessageCard";
import { Problem, Ready, Thumb, usd, useDesk } from "@/components/desk/Desk";
import { addMissingSale, channelName, finishTask, isNew, isTestMessage, needsCost, needsSale, reminders, restock, saleOf, saveNumbers, type Desk } from "@/lib/desk";
import { austinDate, ledger } from "@/lib/operations";
import { amount } from "@/lib/speech";
import { dollarsToCents } from "@/lib/store";
import type { Product } from "@/lib/types";

const GOAL = 10000;
export default function HomePage() {
  return <Ready><Home /></Ready>;
}
function Home() {
  const { desk, add } = useDesk();
  const [all, setAll] = useState(false);
  const jobs = [
    ...reminders(desk).map((r) => <Reminder key={r.t.id} {...r} />),
    ...desk.messages.filter((m) => isNew(m) && !isTestMessage(m)).map((m) => <MessageCard key={m.id} m={m} />),
    ...needsSale(desk).map((p) => <MissingSale key={"s" + p.id} p={p} />),
    ...needsCost(desk).map((p) => <Cost key={"c" + p.id} p={p} desk={desk} />),
  ];
  const n = jobs.length, month = austinDate().slice(0, 7), net = ledger(desk).period(month);
  const name = new Date(month + "-15T12:00:00Z").toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{n ? `${n} thing${n > 1 ? "s" : ""} need${n > 1 ? "" : "s"} you` : "Nothing needs you right now"}</h1>
        <button className="btn max-md:w-full" onClick={add}><Plus size={18} />Add item</button>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-label="Needs you" className="grid gap-3">
          {all ? jobs : jobs.slice(0, 5)}
          {!n && <p className="card p-5">New messages, missing numbers and price reminders show up here.</p>}
          {n > 5 && !all && <button className="btn-ghost" onClick={() => setAll(true)}>Show {n - 5} more</button>}
        </section>
        <div className="grid gap-4">
          <section className="rounded-[20px] bg-[#101828] p-5 text-white">
            <p className="text-sm text-[#d0d5dd]">Profit in {name}</p>
            <p className="text-[44px] font-bold leading-tight tracking-tight">{usd(dollarsToCents(net.net)!)}</p>
            <div className="my-3 h-2.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.min(100, Math.max(1.5, (net.net / GOAL) * 100))}%` }} /></div>
            <p>{net.net >= GOAL ? "You reached $10,000 this month." : `${usd(Math.round((GOAL - net.net) * 100))} to go to reach $10,000`}</p>
            {net.excluded > 0 && <p className="mt-2 text-sm text-amber-300">{net.excluded === 1 ? "1 sale is" : `${net.excluded} sales are`} not counted until you confirm the cost.</p>}
          </section>
          <section className="card grid gap-1 p-5">
            <Line href="/admin/items" a="For sale" b={String(desk.products.filter((p) => p.isPublished).length)} />
            <Line href="/admin/items#draft" a="Not posted yet" b={String(desk.products.filter((p) => !p.isPublished && p.status !== "sold").length)} />
            <Line href="/admin/waitlist" a="Buyers on the waitlist" b={String(desk.waiting)} />
          </section>
        </div>
      </div>
    </div>
  );
}
const Line = ({ href, a, b }: { href: string; a: string; b: string }) => <Link href={href} className="flex min-h-11 items-center justify-between font-semibold hover:text-[var(--brand)]"><span>{a}</span><span className="text-lg">{b}</span></Link>;

function Job({ p, title, note, children, error }: { p: Product; title: string; note: string; children: React.ReactNode; error: string }) {
  return (
    <article className="card grid gap-3 p-4">
      <div className="flex items-center gap-3"><Thumb src={p.images[0]} name={p.title} /><div className="min-w-0"><h2 className="font-bold leading-snug">{title}</h2><p className="muted text-sm">{note}</p></div></div>
      {children}
      <Problem>{error}</Problem>
    </article>
  );
}
function useAct() {
  const { reload, say } = useDesk();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const act = async (f: () => Promise<string>, done: string) => {
    setBusy(true); setError("");
    const e = await f();
    if (e) setError(e); else say(done);
    await reload();
    setBusy(false);
  };
  return { busy, error, setError, act };
}
function Reminder({ t, p }: ReturnType<typeof reminders>[number]) {
  const { busy, error, act } = useAct(), place = channelName(t.channel).replace(" post", "");
  const sold = t.action !== "update_price";
  return (
    <Job p={p} error={error} title={sold ? `Mark ${p.title} sold on ${place}` : `Change ${p.title} to ${usd(dollarsToCents(p.price) ?? 0)} on ${place}`} note={sold ? "It’s already off your website." : "Your website already shows the new price."}>
      <button className="btn w-fit" disabled={busy} onClick={() => void act(() => finishTask(t), "Done.")}>I did it</button>
    </Job>
  );
}
function Cost({ p, desk }: { p: Product; desk: Desk }) {
  const sale = saleOf(desk, p), guess = sale ? dollarsToCents(sale.costBasis) : dollarsToCents(p.purchaseCost);
  const [v, setV] = useState(guess ? String(guess / 100) : ""), { busy, error, setError, act } = useAct();
  return (
    <Job p={p} error={error} title={guess ? `Did you pay ${usd(guess)} for ${p.title}?` : `What did you pay for ${p.title}?`} note={sale ? `Sold for ${usd(dollarsToCents(sale.salePrice)!)}. It counts as profit once you confirm.` : "Only you see this. It shows your real profit."}>
      <div className="flex items-end gap-2"><label className="grid flex-1 gap-1.5"><span className="label">You paid</span><input className="input" inputMode="decimal" placeholder="$" value={v} onChange={(e) => setV(e.target.value)} /></label>
        <button className="btn" disabled={busy} onClick={() => { const c = amount(v); if (c == null || Number.isNaN(c)) return setError("Type the amount as a number."); void act(() => saveNumbers(p, sale, null, c), "Saved."); }}>{guess && amount(v) === guess ? "Yes" : "Save"}</button></div>
    </Job>
  );
}
function MissingSale({ p }: { p: Product }) {
  const [v, setV] = useState(""), [c, setC] = useState(p.purchaseCost == null ? "" : String(p.purchaseCost)), [day, setDay] = useState(p.soldDate ?? austinDate()), { busy, error, setError, act } = useAct();
  return (
    <Job p={p} error={error} title={`What did ${p.title} sell for?`} note="It says sold, but there is no sale, so its profit is missing.">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <label className="grid gap-1.5"><span className="label">Sold for</span><input className="input" inputMode="decimal" placeholder="$" value={v} onChange={(e) => setV(e.target.value)} /></label>
        <label className="grid gap-1.5"><span className="label">You paid</span><input className="input" inputMode="decimal" placeholder="$" value={c} onChange={(e) => setC(e.target.value)} /></label>
        <label className="grid gap-1.5 max-sm:col-span-2"><span className="label">Day sold</span><input className="input" type="date" max={austinDate()} value={day} onChange={(e) => setDay(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={busy} onClick={() => { const a = amount(v), b = amount(c); if (!a || Number.isNaN(a) || Number.isNaN(b)) return setError("Type the amounts as numbers."); if (!day) return setError("Choose the day it sold."); void act(() => addMissingSale(p, a, b, day), "Sale added."); }}>Save sale</button>
        <button className="btn-ghost" disabled={busy} onClick={() => void act(() => restock(p), "It’s back under Not posted.")}>It wasn’t sold</button>
      </div>
    </Job>
  );
}
