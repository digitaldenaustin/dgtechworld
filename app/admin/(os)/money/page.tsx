"use client";
import Link from "next/link";
import { useState } from "react";
import { Ready, usd, useDesk } from "@/components/desk/Desk";
import { isLive } from "@/lib/desk";
import { saleNetProfit } from "@/lib/calc";
import { austinDate, ledger } from "@/lib/operations";
import { dollarsToCents } from "@/lib/store";

const label = (m: string) => new Date(m + "-15T12:00:00Z").toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
export default function MoneyPage() {
  return <Ready><Money /></Ready>;
}
function Money() {
  const { desk } = useDesk();
  const books = ledger(desk), now = austinDate().slice(0, 7), months = [...new Set([now, ...books.months])].sort().reverse();
  const [month, setMonth] = useState(now), [avg, setAvg] = useState<number | null>(null);
  const t = books.period(month), sales = books.sales.filter((x) => x.saleDate.startsWith(month));
  const real = books.known.length ? Math.round(books.known.reduce((a, x) => a + saleNetProfit(x), 0) / books.known.length) : null;
  const each = avg ?? (real && real > 0 ? Math.min(400, Math.max(50, real)) : 179), need = Math.ceil(10000 / each);
  const live = desk.products.filter(isLive);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="text-3xl font-bold tracking-tight">{usd(dollarsToCents(t.net)!)} profit</h1>
        <label className="grid gap-1 text-sm font-semibold">Month<select className="input" value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m} value={m}>{label(m)}</option>)}</select></label></div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card p-5"><h2 className="text-lg font-bold">Sold</h2>
          <ul>{sales.map((x) => <li key={x.id} className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-3 last:border-0"><span className="min-w-0"><b className="block">{x.productTitle}</b><span className="muted text-sm">Sold for {usd(dollarsToCents(x.salePrice)!)}{books.confirmed(x) ? `, paid ${usd(dollarsToCents(x.costBasis)!)}` : ""}</span></span>
            {books.confirmed(x) ? <b>{usd(dollarsToCents(saleNetProfit(x))!)}</b> : <Link className="chip chip-warning shrink-0" href="/admin">Confirm cost</Link>}</li>)}</ul>
          {!sales.length && <p className="muted mt-2">No sales in {label(month)} yet.</p>}
          {t.overhead > 0 && <p className="mt-3 flex justify-between font-semibold"><span>Expenses and ads</span><span>-{usd(dollarsToCents(t.overhead)!)}</span></p>}
          <p className="muted mt-3 text-sm">{t.excluded ? `${t.excluded} sale${t.excluded > 1 ? "s are" : " is"} not counted yet. ` : ""}<Link className="underline" href="/admin/expenses">Add an expense</Link></p></section>
        <div className="grid gap-4">
          <section className="rounded-[20px] bg-[#101828] p-5 text-white"><p className="text-sm text-[#d0d5dd]">To make $10,000 in a month</p><p className="text-4xl font-bold tracking-tight">{need} sales</p><p className="my-3">About {Math.ceil(need / 4.3)} a week</p>
            <label className="grid gap-2 font-semibold">If you make ${each} on each sale<input type="range" min={50} max={400} value={each} onChange={(e) => setAvg(+e.target.value)} className="w-full accent-amber-500" /></label>
            <p className="mt-2 text-sm text-[#d0d5dd]">{real != null ? `Your real average so far is $${real}.` : "This is a guess until your first confirmed sale."}</p></section>
          <section className="card grid gap-2 p-5"><h2 className="text-lg font-bold">For sale now</h2>
            <p className="flex justify-between"><span>Asking prices together</span><b>{usd(live.reduce((a, p) => a + (dollarsToCents(p.price) ?? 0), 0))}</b></p>
            <p className="flex justify-between"><span>Items without a cost</span><b>{live.filter((p) => p.purchaseCost == null).length}</b></p></section>
        </div>
      </div>
    </div>
  );
}
