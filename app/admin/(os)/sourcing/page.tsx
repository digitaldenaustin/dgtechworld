"use client";
import {austinDate} from "@/lib/operations";
import { useMemo, useState } from "react";
import { useAdminData, uid, syncSearch, syncDeal, syncComp, syncProduct } from "@/lib/store";
import { money } from "@/lib/calc";
import { CATEGORIES } from "@/lib/types";
import { SOURCING_PLATFORMS, WATCH_STATUSES, evaluateDeal, parseDealImport,
  compStats, compStatsByKind, suggestedResaleByKind, matchSearch, EBAY_ENV, VENDOR_GATES,
  dealEconomics, dealScore, findDuplicateDeals, priceDrop, recordPrice,
  FRAUD_INDICATORS, checklistFor, dealToInventoryDraft, dataLabel,
  type SavedSearch, type SourcingDeal, type PriceComp, type WatchStatus } from "@/lib/phase5";

const num=(v:string)=>{const n=Number(v);return Number.isFinite(n)?n:0;};
const Section=({t,children}:{t:string;children:React.ReactNode})=>(
  <section className="card p-5"><h2 className="text-lg font-bold tracking-tight">{t}</h2>
  <div className="mt-3 grid gap-3">{children}</div></section>);

export default function SourcingPage(){
  const {data,update,ready,source}=useAdminData();
  const [msg,setMsg]=useState("");
  const [search,setSearch]=useState({name:"",platform:"Facebook Marketplace",category:"Phones",keywords:"",maxPrice:"",radius:"60",model:"",condition:""});
  const [deal,setDeal]=useState({title:"",price:"",url:"",platform:"Facebook Marketplace",category:"Phones",resale:"",target:"100",expenses:"15",seller:"",condition:"Good"});
  const [paste,setPaste]=useState(""); const [pastePlatform,setPastePlatform]=useState("Facebook Marketplace");
  const [comp,setComp]=useState({item:"",source:"eBay sold",price:"",date:austinDate(),url:"",kind:"sold"});
  const [filter,setFilter]=useState("open");
  const deals=useMemo(()=>data.deals.filter(d=>filter==="all"||filter==="open"
    ? !["bought","passed","expired"].includes(d.status)||filter==="all"
    : d.status===filter),[data.deals,filter]);
  const stats=useMemo(()=>compStatsByKind(data.comps),[data.comps]);
  const dupes=useMemo(()=>findDuplicateDeals(data.deals),[data.deals]);
  if(!ready) return <p className="muted">Loading…</p>;
  const note=(r:{error:string|null},ok:string)=>setMsg(r.error?`Saved locally; sync: ${r.error} (migration 010 may need applying)`:ok);

  const addSearch=async()=>{ if(!search.name.trim()&&!search.keywords.trim()){setMsg("Name the search or add keywords.");return;}
    const s:SavedSearch={id:uid(),name:search.name||search.keywords,platform:search.platform,
      category:search.category,keywords:search.keywords,model:search.model||undefined,condition:search.condition||undefined,
      maxPrice:search.maxPrice?num(search.maxPrice):null,
      radiusMiles:Math.min(200,Math.max(1,num(search.radius)||60)),active:true};
    update({...data,searches:[s,...data.searches]}); note(await syncSearch(s),
      "Saved search recorded. Alerts are manual/official-platform only — no scraping or auto-messaging."); };
  const addDeal=async(d:SourcingDeal)=>{ update({...data,deals:[d,...data.deals]});
    note(await syncDeal(d),"Deal added to watchlist. You contact/inspect/pay personally."); };
  const addManual=()=>{ if(!deal.title.trim()){setMsg("Paste a title.");return;}
    const resale=deal.resale?num(deal.resale):suggestedResaleByKind(data.comps,deal.title);
    addDeal({id:uid(),title:deal.title,platform:deal.platform,url:deal.url||undefined,
      askingPrice:num(deal.price),category:deal.category,status:"new",
      expectedResale:resale,targetProfit:num(deal.target)||100,expenses:num(deal.expenses),seller:deal.seller||undefined,condition:deal.condition,sourceLabel:"manual"}); };
  const importPaste=async()=>{ const drafts=parseDealImport(paste,pastePlatform);
    if(!drafts.length){setMsg("Nothing parsed — one deal per line: Title | $450 | URL");return;}
    const rows=drafts.map(d=>({...d,id:uid(),
      expectedResale:suggestedResaleByKind(data.comps,d.title),targetProfit:100,expenses:15}));
    update({...data,deals:[...rows,...data.deals]});
    for(const r of rows) await syncDeal(r);
    setPaste(""); setMsg(`Imported ${rows.length} deal(s) to watchlist (manual paste; nothing fetched or messaged).`); };
  const setStatus=async(d:SourcingDeal,status:WatchStatus)=>{
    const next={...d,status}; update({...data,deals:data.deals.map(x=>x.id===d.id?next:x)});
    note(await syncDeal(next),`Status: ${status}`); };
  const addComp=async()=>{ if(!comp.item.trim()||!num(comp.price)){setMsg("Comp needs item + price.");return;}
    const c:PriceComp={id:uid(),item:comp.item,source:comp.source,price:num(comp.price),
      compDate:comp.date,url:comp.url||undefined,kind:comp.kind as "sold"|"asking"};
    update({...data,comps:[c,...data.comps]}); note(await syncComp(c),"Price comp recorded with source/date."); };

  return <div className="grid gap-4">
    <div><h1 className="text-2xl font-bold tracking-tight">Sourcing command center</h1>
    <p className="muted text-sm">Manual, human-in-the-loop · Austin + 60 miles · Source: {source}.
    No scraping, auto-messaging, or auto-purchase. Max buy = quick-sale − target profit − expenses.</p>
    {msg&&<p className="text-sm font-medium mt-2">{msg}</p>}</div>

    <Section t="Saved searches">
      <div className="grid gap-2 sm:grid-cols-3">
        <input className="input" placeholder="Name (e.g. iPhone 15 Pro)" value={search.name} onChange={e=>setSearch({...search,name:e.target.value})}/>
        <select className="input" value={search.platform} onChange={e=>setSearch({...search,platform:e.target.value})}>
          {SOURCING_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <select className="input" value={search.category} onChange={e=>setSearch({...search,category:e.target.value})}>
          {CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        <input className="input" placeholder="Keywords" value={search.keywords} onChange={e=>setSearch({...search,keywords:e.target.value})}/>
        <input className="input" placeholder="Max price $" inputMode="numeric" value={search.maxPrice} onChange={e=>setSearch({...search,maxPrice:e.target.value})}/>
        <input className="input" placeholder="Model" value={search.model} onChange={e=>setSearch({...search,model:e.target.value})}/>
        <input className="input" placeholder="Condition (e.g. Like New)" value={search.condition} onChange={e=>setSearch({...search,condition:e.target.value})}/>
        <input className="input" placeholder="Radius mi (60)" inputMode="numeric" value={search.radius} onChange={e=>setSearch({...search,radius:e.target.value})}/>
      </div>
      <button className="btn btn-sm w-fit" onClick={addSearch}>Save search</button>
      {data.searches.length===0?<p className="muted text-sm">No saved searches yet.</p>:
      <ul className="grid gap-2">{data.searches.map(s=>{const hits=data.deals.filter(d=>matchSearch(s,d)).length;
        return <li key={s.id} className="text-sm"><strong>{s.name}</strong> · {s.platform} · {s.category} ·
        “{s.keywords}”{s.maxPrice!=null?` · ≤${money(s.maxPrice)}`:""} · {s.radiusMiles}mi · {hits} watchlist match(es)
        <button className="btn-ghost btn-sm ml-2" onClick={async()=>{const n={...s,active:!s.active};
          update({...data,searches:data.searches.map(x=>x.id===s.id?n:x)}); await syncSearch(n);}}>
          {s.active?"Pause":"Resume"}</button></li>;})}</ul>}
    </Section>

    <Section t="Import a deal (paste — nothing is fetched)">
      <div className="grid gap-2 sm:grid-cols-4">
        <input className="input" placeholder="Title" value={deal.title} onChange={e=>setDeal({...deal,title:e.target.value})}/>
        <input className="input" placeholder="Asking $" inputMode="numeric" value={deal.price} onChange={e=>setDeal({...deal,price:e.target.value})}/>
        <input className="input" placeholder="Listing URL" value={deal.url} onChange={e=>setDeal({...deal,url:e.target.value})}/>
        <select className="input" value={deal.platform} onChange={e=>setDeal({...deal,platform:e.target.value})}>
          {SOURCING_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <input className="input" placeholder="Expected resale $ (or comps median)" inputMode="numeric" value={deal.resale} onChange={e=>setDeal({...deal,resale:e.target.value})}/>
        <input className="input" placeholder="Target profit $" inputMode="numeric" value={deal.target} onChange={e=>setDeal({...deal,target:e.target.value})}/>
        <input className="input" placeholder="Expenses $" inputMode="numeric" value={deal.expenses} onChange={e=>setDeal({...deal,expenses:e.target.value})}/>
        <select className="input" value={deal.category} onChange={e=>setDeal({...deal,category:e.target.value})}>
          {CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
      </div>
      <div className="grid gap-2 sm:grid-cols-2"><input className="input" placeholder="Seller (duplicate detection)" value={deal.seller} onChange={e=>setDeal({...deal,seller:e.target.value})}/><input className="input" placeholder="Condition" value={deal.condition} onChange={e=>setDeal({...deal,condition:e.target.value})}/></div>
      <button className="btn btn-sm w-fit" onClick={addManual}>Evaluate + add to watchlist</button>
      <textarea className="input" rows={3} placeholder={"Bulk paste alerts, one per line:\nPS5 Pro 2TB | $650 | https://…"}
        value={paste} onChange={e=>setPaste(e.target.value)}/>
      <div className="flex flex-wrap gap-2">
        <select className="input" value={pastePlatform} onChange={e=>setPastePlatform(e.target.value)}>
          {SOURCING_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <button className="btn btn-sm" onClick={importPaste}>Import pasted alerts</button></div>
    </Section>

    <Section t={`Watchlist (${deals.length})`}>
      <select className="input w-fit" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="open">Open</option><option value="all">All</option>
        {WATCH_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
      {deals.length===0?<p className="muted text-sm">No deals here yet — import one above.</p>:
      <ul className="grid gap-2">{deals.map(d=>{const e=evaluateDeal(d); const sc=dealScore(d); const ec=dealEconomics(d); const drop=priceDrop(d); const isDupe=dupes.some(x=>x.deal.id===d.id);
        return <li key={d.id} className="text-sm border-b pb-2">
          <strong>{d.title}</strong> · {money(d.askingPrice)} · {d.platform}
          {d.url&&<> · <a className="underline" href={d.url} target="_blank" rel="noreferrer">listing</a></>}
          <span className="chip chip-warning ml-2">{e.verdict}</span>{sc.score!=null&&<span className="chip ml-1">score {sc.score} · {sc.priority}</span>}<span className="chip ml-1">{dataLabel(d)}</span>{isDupe&&<span className="chip chip-warning ml-1">possible duplicate</span>}{drop&&<span className="chip chip-success ml-1">↓ {money(drop.drop)} ({drop.pct.toFixed(0)}%)</span>}
          {e.maxBuyPrice!=null&&<> · max buy {money(Math.max(0,e.maxBuyPrice))} ·
            est. profit {money(e.estimatedProfit??0)} · ROI {e.roiPercent?.toFixed(0)}%</>}
          <span className="muted block">{e.note}</span>
          {ec&&<span className="muted block">Quick-sale {money(ec.quickSale)} · normal {money(ec.normalResale)} · net {money(ec.netQuick)}/{money(ec.netNormal)} · ROI {ec.roiQuick?.toFixed(0)}%</span>}
          <span className="muted block">Inspect: {checklistFor(d.category).join(" · ")}</span>
          <select className="input w-fit mt-1" value={d.status}
            onChange={ev=>setStatus(d,ev.target.value as WatchStatus)}>
            {WATCH_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <span className="ml-2 inline-flex gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={async()=>{
              const v=prompt("New asking price $ (manual price-drop tracking)",String(d.askingPrice));
              if(!v) return; const next=recordPrice(d,num(v));
              update({...data,deals:data.deals.map(x=>x.id===d.id?next:x)}); note(await syncDeal(next),"Price recorded.");}}>Record price</button>
            <button type="button" className="btn-ghost btn-sm" onClick={async()=>{
              const draft=dealToInventoryDraft(d,uid());
              const bought={...d,status:"bought" as WatchStatus};
              update({...data,products:[draft as never,...data.products],deals:data.deals.map(x=>x.id===d.id?bought:x)});
              const r=await syncProduct(draft as never); await syncDeal(bought);
              note(r,"Converted to purchased inventory draft — test, add photos, then publish. No re-entry.");}}>Convert → inventory draft</button>
          </span>
        </li>;})}</ul>}
    </Section>

    <Section t="Price comps">
      <div className="grid gap-2 sm:grid-cols-4">
        <input className="input" placeholder="Item (e.g. PS5 Pro 2TB)" value={comp.item} onChange={e=>setComp({...comp,item:e.target.value})}/>
        <input className="input" placeholder="Source (eBay sold / local sale)" value={comp.source} onChange={e=>setComp({...comp,source:e.target.value})}/>
        <input className="input" placeholder="Price $" inputMode="numeric" value={comp.price} onChange={e=>setComp({...comp,price:e.target.value})}/>
        <input className="input" type="date" value={comp.date} onChange={e=>setComp({...comp,date:e.target.value})}/>
        <select className="input" value={comp.kind} onChange={e=>setComp({...comp,kind:e.target.value})}><option value="sold">Sold comp</option><option value="asking">Asking comp</option></select>
      </div>
      <button className="btn btn-sm w-fit" onClick={addComp}>Record comp</button>
      <p className="muted text-sm">Sold: {stats.sold.count}{stats.sold.median!=null?` · median ${money(stats.sold.median)}`:""} ·
        Asking: {stats.asking.count}{stats.asking.median!=null?` · median ${money(stats.asking.median)}`:""} (kept distinct).
        Suggested resale prefers sold median, ≥3 comps — never invented.</p>
      <ul className="grid gap-1">{data.comps.slice(0,20).map(c=>
        <li key={c.id} className="text-sm">{c.item} · {money(c.price)} · {c.kind??"sold"} · {c.source} · {c.compDate}</li>)}</ul>
    </Section>

    <Section t="Fraud indicators — walk away if you see these"><ul className="muted text-sm list-disc pl-5">{FRAUD_INDICATORS.map(f=><li key={f}>{f}</li>)}</ul><p className="muted text-sm">Marketplace Monitor: manual alert import only unless official support is verified (gates below). All data here is labeled manual vs live; prices/availability are never fabricated.</p></Section>
    <Section t="Integrations — readiness & verification gates">
      <p className="text-sm"><strong>eBay Browse API: disabled</strong> until owner credentials exist.
      Required server env names: {EBAY_ENV.join(", ")}. Owner creates the eBay developer app and sets
      them server-side — never paste secrets in chat or admin. No fake comp data is shown.</p>
      {VENDOR_GATES.map(v=><div key={v.vendor}><p className="text-sm font-medium">{v.vendor}</p>
        <ul className="muted text-sm list-disc pl-5">{v.gates.map(g=><li key={g}>{g}</li>)}</ul></div>)}
      <p className="muted text-sm">Connect a vendor only after every gate passes + explicit owner approval.
      Official APIs/authorized workflows only.</p>
    </Section>
  </div>;
}
