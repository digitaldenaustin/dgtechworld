"use client";
import Link from "next/link";
import { useAdminData, uid } from "@/lib/store";
import { money, saleNetProfit, productAging, profitSummaries } from "@/lib/calc";
import { downloadCsv } from "@/lib/csv";
import { BarChart } from "@/components/Charts";
import type { Product } from "@/lib/types";
export default function Dashboard() {
  const { data, update, ready, source, error } = useAdminData();
  if (!ready) return <p className="font-bold">Loading dashboard…</p>;
  const isVerified = (p:typeof data.products[0]) =>
    p.status!=="pending_verification" && p.costVerified && p.availabilityVerified;
  const avail = data.products.filter(p=>p.status==="available"&&isVerified(p));
  const unverified = data.products.filter(p=>!isVerified(p)&&p.status!=="sold"&&p.status!=="archived");
  const invValue = avail.reduce((s,p)=>s+(p.price??0),0);
  const unverifiedValue = unverified.reduce((s,p)=>s+(p.price??0),0);
  const costValue = data.products.filter(p=>p.status!=="sold"&&isVerified(p))
    .reduce((s,p)=>s+(p.purchaseCost??0),0);
  const revenue = data.sales.reduce((s,x)=>s+x.salePrice,0);
  const profit = data.sales.reduce((s,x)=>s+saleNetProfit(x),0);
  const expenses = data.expenses.reduce((s,x)=>s+x.amount,0);
  const adSpend = data.ads.reduce((s,x)=>s+x.amount,0);
  const byMonth = (fn:(s:typeof data.sales[0])=>number) => {
    const m=new Map<string,number>();
    data.sales.forEach(s=>{const k=s.saleDate.slice(0,7);m.set(k,(m.get(k)??0)+fn(s));});
    return [...m.entries()].sort().slice(-6).map(([label,value])=>({label,value})); };
  const aging = data.products.filter(p=>["available","pending","pending_verification"].includes(p.status))
    .map(p=>({p,a:productAging(p)}))
    .filter(x=>(x.a.days??0)>=3).sort((x,y)=>(y.a.days??0)-(x.a.days??0));
  const attention = data.products.filter(p=>
    (p.status==="available"&&p.price==null)||!p.images.length||p.purchaseCost==null);
  function loadDemo() {
    if (data.products.some(p=>p.id==="test-demo-1")) return;
    const demo: Product = { id:"test-demo-1", slug:"test-demo-ps5-slim", isTestData:true,
      title:"TEST DEMO — PS5 Slim Disc 1TB", shortTitle:"TEST PS5 Slim", category:"Gaming",
      brand:"Sony", storage:"1TB", condition:"Good", status:"available", isPublished:false,
      summary:"Labeled test item for purchase-to-sale workflow demo. Not published.",
      highlights:["Disc edition","Tested"], included:["Console","Controller","Cables"],
      notes:["Cash only"], images:[], price:399, purchaseCost:260,
      purchaseDate:new Date().toISOString().slice(0,10),
      listingDate:new Date(Date.now()-9*86400000).toISOString().slice(0,10),
      createdAt:new Date(Date.now()-9*86400000).toISOString() };
    update({ ...data, products:[demo,...data.products],
      purchases:[{id:uid(),productId:demo.id,productTitle:demo.title,
        date:demo.purchaseDate!,cost:260,source:"TEST DEMO",isTestData:true},...data.purchases] });
  }
  const summaries = profitSummaries(data.sales, data.expenses, data.ads);
  const agingAlerts = [3,7,14,21,30].map(d=>({days:d,
    count:aging.filter(x=>(x.a.days??0)>=d).length})).filter(x=>x.count>0);
  const cards:[string,string][] = [
    ["Confirmed inventory value",money(invValue)],["Capital in stock (verified cost)",money(costValue)],
    ["Unverified imports (excluded)",`${unverified.length} items · ${money(unverifiedValue)} asking`],
    ["Available / total items",`${avail.length} / ${data.products.length}`],
    ["Revenue (recorded sales)",money(revenue)],["Net profit (sales)",money(profit)],
    ["Expenses",money(expenses)],["Ad spend",money(adSpend)],
    ["Avg profit / sale",data.sales.length?money(profit/data.sales.length):"—"]];
  return (<div className="grid gap-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-3xl font-black">Dashboard</h1>
      <p className="text-sm font-bold text-slate-500">
        Data source: {source==="supabase"?"Supabase":"Local dev storage (labeled test/seed data — connect Supabase for production)"}</p></div>
      <div className="flex gap-2">
        <button onClick={loadDemo} className="btn-ghost">Load TEST demo item</button>
        <Link href="/admin/inventory" className="btn">+ Quick-add inventory</Link>
      </div>
    </div>
    {error && <p className="rounded-xl bg-amber-50 p-3 font-bold text-amber-800">{error}</p>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(([k,v])=>(<div key={k} className="card p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs font-black uppercase tracking-wide text-slate-500">{k}</div>
        <div className="mt-2 text-2xl font-black">{v}</div></div>))}
    </div>
    <div className="card p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-black">Profit summaries (sales net − expenses − ad spend)</h3>
        <div className="flex flex-wrap gap-1">
          <button className="btn-ghost" onClick={()=>downloadCsv("inventory.csv",
            data.products.map(p=>({title:p.title,slug:p.slug,status:p.status,
              published:p.isPublished,price:p.price??"",cost:p.purchaseCost??"",
              repair:p.repairCost??0,accessories:p.accessoriesCost??0,
              transport:p.transportCost??0,advertising:p.advertisingCost??0,
              listing_date:p.listingDate??"",serial_imei:p.serialImeiPrivate??""})))}>Inventory CSV</button>
          <button className="btn-ghost" onClick={()=>downloadCsv("sales.csv",
            data.sales.map(s=>({date:s.saleDate,product:s.productTitle,platform:s.platform,
              sale_price:s.salePrice,cost_basis:s.costBasis,fees:s.fees,shipping:s.shippingCost,
              tax:s.tax??0,packaging:s.packagingCost,other:s.otherExpenses,
              net_profit:saleNetProfit(s)})))}>Sales CSV</button>
          <button className="btn-ghost" onClick={()=>downloadCsv("expenses.csv",
            data.expenses.map(e=>({date:e.date,category:e.category,vendor:e.vendor??"",
              amount:e.amount,product_id:e.productId??"",notes:e.notes??""})))}>Expenses CSV</button>
        </div></div>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaries.map(s=>(<div key={s.label} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800">
          <div className="label">{s.label}</div>
          <div className={`mt-1 text-xl font-black ${s.net<0?"text-red-600":"text-emerald-600"}`}>{money(s.net)}</div>
          <div className="text-xs text-slate-500">{s.salesCount} sales · rev {money(s.revenue)}
            · exp {money(s.expenses)} · ads {money(s.adSpend)}</div></div>))}
      </div>
      {agingAlerts.length>0&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800 dark:bg-slate-800 dark:text-amber-300">
        Aging alerts: {agingAlerts.map(a=>`${a.count} item(s) ${a.days}+ days`).join(" · ")}
        {" "}— day 3 listing quality, 7 pricing, 14 channel/price, 21 wholesale, 30 justify holding.</p>}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <BarChart title="Revenue by month" data={byMonth(s=>s.salePrice)}/>
      <BarChart title="Net profit by month" data={byMonth(s=>saleNetProfit(s))}/>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-black">Inventory aging (3+ days)</h3>
        {aging.length===0?<p className="mt-2 text-sm text-slate-500">Nothing aging. Set listing dates to track day 3/7/14/21/30 reviews.</p>
        :<ul className="mt-3 grid gap-2">{aging.map(({p,a})=>(
          <li key={p.id} className="flex justify-between gap-3 text-sm">
            <span><b>{p.shortTitle}</b> — {a.label}</span><span className="text-slate-500">{a.action}</span></li>))}</ul>}
      </div>
      <div className="card p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-black">Needs attention</h3>
        {attention.length===0?<p className="mt-2 text-sm text-slate-500">All items have price, photos and cost.</p>
        :<ul className="mt-3 grid gap-2 text-sm">{attention.slice(0,8).map(p=>(
          <li key={p.id}><b>{p.shortTitle}</b>: {[
            p.price==null?"no price":null, !p.images.length?"no photos":null,
            p.purchaseCost==null?"cost unknown":null].filter(Boolean).join(", ")}</li>))}</ul>}
      </div>
    </div>
  </div>);
}
