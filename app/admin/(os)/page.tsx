"use client";
import {OperatingGoals} from "@/components/OperatingGoals";
import {austinDate,ledger} from "@/lib/operations";
import Link from "next/link";
import { Plus, TriangleAlert, Clock, Download, ChevronRight, PackageCheck } from "lucide-react";
import { useAdminData, uid } from "@/lib/store";
import { money, saleNetProfit, productAging, profitSummaries } from "@/lib/calc";
import { downloadCsv } from "@/lib/csv";
import { BarChart } from "@/components/Charts";
import { statusLabel } from "@/lib/format";
import type { Product } from "@/lib/types";

const isDev = process.env.NODE_ENV === "development";

export default function Dashboard() {
  const { data, update, ready, error } = useAdminData();
  if (!ready) return <p className="muted font-medium">Loading…</p>;
  if(error)return <p role="alert">Dashboard totals unavailable. Refresh to retry loading the complete records.</p>;
  const isVerified = (p: Product) =>
    !p.isTestData && p.purchaseCost!=null && p.status !== "pending_verification" && p.costVerified && p.availabilityVerified;
  const avail = data.products.filter(p => p.status === "available" && isVerified(p));
  const unverified = data.products.filter(p => !p.isTestData && !isVerified(p) && p.status !== "sold" && p.status !== "archived");
  const invValue = avail.reduce((s,p) => s + (p.price ?? 0), 0);
  const unverifiedValue = unverified.reduce((s,p) => s + (p.price ?? 0), 0);
  const capital = data.products.filter(p => !["sold","archived"].includes(p.status) && isVerified(p))
    .reduce((s,p) => s + (p.purchaseCost ?? 0), 0);
  const books=ledger(data);
  const day=austinDate();
  const month=day.slice(0,7);
  const revenue=books.sales.reduce((sum,row)=>sum+row.salePrice,0);
  const profit=books.period().net;
  const byMonth=(fn:(s:typeof data.sales[0])=>number)=>books.months.map(label=>({
    label,value:books.sales.filter(s=>s.saleDate.startsWith(label)).reduce((sum,s)=>sum+fn(s),0)
  }));
  const aging = data.products
    .filter(p => ["available","pending","pending_verification"].includes(p.status))
    .map(p => ({ p, a: productAging(p) }))
    .filter(x => (x.a.days ?? 0) >= 3)
    .sort((x,y) => (y.a.days ?? 0) - (x.a.days ?? 0));
  const attention = data.products.filter(p =>
    p.status !== "sold" && p.status !== "archived" &&
    ((p.status === "available" && p.price == null) || !p.images.length || p.purchaseCost == null));
  const summaries = profitSummaries(books.known,books.expenses,books.ads,new Date(day+"T12:00:00Z"));

  function loadDemo() {
    if (data.products.some(p => p.id === "test-demo-1")) return;
    const demo: Product = { id: "test-demo-1", slug: "test-demo-ps5-slim", isTestData: true,
      title: "TEST DEMO — PS5 Slim Disc 1TB", shortTitle: "TEST PS5 Slim", category: "Gaming",
      brand: "Sony", storage: "1TB", condition: "Good", status: "available", isPublished: false,
      summary: "Labeled test item for purchase-to-sale workflow demo. Not published.",
      highlights: ["Disc edition","Tested"], included: ["Console","Controller","Cables"],
      notes: ["Cash only"], images: [], price: 399, purchaseCost: 260,
      purchaseDate: austinDate(),
      listingDate: new Date(Date.now() - 9*86400000).toISOString().slice(0,10),
      createdAt: new Date(Date.now() - 9*86400000).toISOString() };
    update({ ...data, products: [demo, ...data.products],
      purchases: [{ id: uid(), productId: demo.id, productTitle: demo.title,
        date: demo.purchaseDate!, cost: 260, source: "TEST DEMO", isTestData: true }, ...data.purchases] });
  }

  const kpis = [
    { label: "Revenue", value: money(revenue), sub: `${books.sales.length} recorded sale${books.sales.length === 1 ? "" : "s"}` },
    { label: "Net profit", value: money(profit),
      sub: books.period().excluded ? `Partial · ${books.period().excluded} missing verified costs` : "After expenses and ads",
      tone: profit < 0 ? "var(--danger)" : undefined },
    { label: "Capital invested", value: money(capital), sub: "Verified cost in stock" },
    { label: "Inventory value", value: money(invValue), sub: `${avail.length} confirmed item${avail.length === 1 ? "" : "s"} for sale` },
  ];

  return (<div className="grid gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">Dashboard</h1>
        <p className="faint text-sm font-medium">DigitalDen · Serving Austin and surrounding communities</p>
      </div>
      <div className="flex gap-2">
        {isDev && <button onClick={loadDemo} className="btn-ghost btn-sm">Load test item</button>}
        <Link href="/admin/inventory#quick-add" className="btn btn-sm"><Plus size={16} />Add product</Link>
      </div>
    </div>


    <OperatingGoals month={month} report={books.period(month)}/>
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers">
      {kpis.map(k => (
        <div key={k.label} className="kpi">
          <div className="kpi-label">{k.label}</div>
          <div className="kpi-value" style={k.tone ? { color: k.tone } : undefined}>{k.value}</div>
          <div className="kpi-sub">{k.sub}</div>
        </div>))}
    </section>

    {(unverified.length > 0 || aging.length > 0 || attention.length > 0) && (
      <section className="card overflow-hidden" aria-label="Needs attention">
        <h2 className="px-5 pb-1 pt-5 font-semibold tracking-tight">Needs attention</h2>
        <div className="divide-y divide-[var(--line)]">
          {unverified.length > 0 && (
            <Link href="/admin/inventory?status=pending_verification"
              className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-[var(--surface-2)]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[var(--warning-soft)] text-[var(--warning)]">
                <PackageCheck size={18} /></span>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px] font-semibold">
                  {unverified.length} item{unverified.length === 1 ? "" : "s"} pending verification</b>
                <span className="faint block text-sm">
                  {money(unverifiedValue)} asking — not counted above until cost and availability are confirmed</span>
              </span>
              <ChevronRight size={18} className="faint shrink-0" />
            </Link>)}
          {aging.slice(0, 4).map(({ p, a }) => (
            <Link key={p.id} href="/admin/inventory"
              className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-[var(--surface-2)]">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${
                (a.days ?? 0) >= 14 ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                  : "bg-[var(--warning-soft)] text-[var(--warning)]"}`}>
                <Clock size={18} /></span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[15px] font-semibold">{p.shortTitle}</b>
                <span className="faint block text-sm">Listed {a.label} · {a.action}</span>
              </span>
              <span className="chip shrink-0">{statusLabel(p.status)}</span>
            </Link>))}
          {attention.length > 0 && (
            <Link href="/admin/inventory"
              className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-[var(--surface-2)]">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[var(--surface-2)] text-[var(--text-2)]">
                <TriangleAlert size={18} /></span>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px] font-semibold">
                  {attention.length} item{attention.length === 1 ? "" : "s"} missing details</b>
                <span className="faint block truncate text-sm">
                  {attention.slice(0, 3).map(p =>
                    `${p.shortTitle} (${[p.price == null ? "no price" : null,
                      !p.images.length ? "no photos" : null,
                      p.purchaseCost == null ? "cost unknown" : null].filter(Boolean).join(", ")})`
                  ).join(" · ")}</span>
              </span>
              <ChevronRight size={18} className="faint shrink-0" />
            </Link>)}
        </div>
      </section>)}

    <section className="card p-5" aria-label="Profit by period">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold tracking-tight">Profit</h2>
        <div className="flex flex-wrap gap-1.5">
          <button className="btn-ghost btn-sm" onClick={() => downloadCsv("inventory.csv",
            data.products.map(p => ({ title: p.title, slug: p.slug, status: p.status,
              published: p.isPublished, price: p.price ?? "", cost: p.purchaseCost ?? "",
              repair: p.repairCost ?? 0, accessories: p.accessoriesCost ?? 0,
              transport: p.transportCost ?? 0, advertising: p.advertisingCost ?? 0,
              listing_date: p.listingDate ?? "", serial_imei: p.serialImeiPrivate ?? "" })))}>
            <Download size={15} />Inventory</button>
          <button className="btn-ghost btn-sm" onClick={() => downloadCsv("sales.csv",
            books.sales.map(s => ({ date: s.saleDate, product: s.productTitle, platform: s.platform,
              sale_price: s.salePrice, cost_basis: s.costBasis, fees: s.fees, shipping: s.shippingCost,
              tax: s.tax ?? 0, packaging: s.packagingCost, other: s.otherExpenses,
              sale_contribution: books.confirmed(s)?saleNetProfit(s):"cost unverified" })))}>
            <Download size={15} />Sales</button>
          <button className="btn-ghost btn-sm" onClick={() => downloadCsv("expenses.csv",
            data.expenses.map(e => ({ date: e.date, category: e.category, vendor: e.vendor ?? "",
              amount: e.amount, product_id: e.productId ?? "", notes: e.notes ?? "" })))}>
            <Download size={15} />Expenses</button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaries.map(s => (
          <div key={s.label} className="rounded-2xl bg-[var(--surface-2)] p-4">
            <div className="kpi-label">{s.label}</div>
            <div className="mt-1 text-[22px] font-bold tracking-tight"
              style={{ color: s.net < 0 ? "var(--danger)" : "var(--success)" }}>{money(s.net)}</div>
            <div className="faint mt-0.5 text-[12.5px]">
              {s.salesCount} sales · {money(s.revenue)} revenue</div>
          </div>))}
      </div>
      <p className="faint mt-3 text-[12.5px]">Costed sales only, less separate operating expenses and ads. Enter each cost once.</p>
    </section>

    <div className="grid gap-4 lg:grid-cols-2">
      <BarChart title="Revenue by month" data={byMonth(s => s.salePrice)} />
      <BarChart title="Net profit by month" data={books.months.map(label=>({label,value:books.period(label).net}))} />
    </div>
  </div>);
}
