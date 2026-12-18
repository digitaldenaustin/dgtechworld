"use client";
import { useMemo, useState } from "react";
import { useAdminData, uid, syncListing, syncProduct, syncPurchase, syncSale } from "@/lib/store";
import { slugify } from "@/lib/format";
import { CATEGORIES, type Product } from "@/lib/types";
import { money, profitSummaries } from "@/lib/calc";
import { analytics, checklistFor, dealCompare, platformListing, type ListingPlatform } from "@/lib/phase3";
import { publishBlockers } from "@/lib/store";
import type { PlatformListing } from "@/lib/types";

const PLATFORMS: ListingPlatform[] = ["Facebook Marketplace","OfferUp","eBay","Swappa","Digital Den Austin"];
const num = (v:string)=>{const n=Number(v);return Number.isFinite(n)?n:0;};

export default function ToolsPage(){
  const {data,update,ready}=useAdminData();
  const [deal,setDeal]=useState({buy:"",local:"",online:"",repairs:"",accessories:"",transport:"",shipping:"25",target:"100"});
  const [productId,setProductId]=useState(""); const [platform,setPlatform]=useState<ListingPlatform>("Facebook Marketplace");
  const [lang,setLang]=useState<"en"|"es">("en"); const [msg,setMsg]=useState("");
  const [track,setTrack]=useState({url:"",views:"",inquiries:"",promoUntil:""});
  const [checks,setChecks]=useState<Record<string,boolean>>({});
  const [draft,setDraft]=useState({title:"",category:"Phones",condition:"Good"});
  const [sale,setSale]=useState({price:"",platform:"local",fees:"",shipping:""});
  const product=data.products.find(p=>p.id===productId) ?? data.products[0];
  const cmp=useMemo(()=>dealCompare({purchasePrice:num(deal.buy),localResale:num(deal.local),
    onlineResale:num(deal.online)||num(deal.local),repairs:num(deal.repairs),
    accessories:num(deal.accessories),transport:num(deal.transport),shipping:num(deal.shipping),
    targetProfit:num(deal.target)}),[deal]);
  const a=useMemo(()=>analytics(data.products,data.sales,data.ads,data.customers),[data]);
  const periods=useMemo(()=>profitSummaries(data.sales.filter(s=>!s.isTestData),
    data.expenses.filter(e=>!e.isTestData),data.ads.filter(x=>!x.isTestData)),[data]);
  if(!ready) return <p className="muted">Loading…</p>;
  const listing=product?platformListing(product,platform,lang):null;
  const copy=async(text:string)=>{try{await navigator.clipboard.writeText(text);setMsg("Copied.");}catch{setMsg("Copy failed — select text manually.");}};
  const saveTracking=async(status="active")=>{
    if(!product)return;
    const existing=data.listings.find(l=>l.productId===product.id&&l.channel===platform);
    const l:PlatformListing={id:existing?.id??uid(),productId:product.id,channel:platform,
      url:track.url||existing?.url,listPrice:listing?.suggestedPrice,status,
      listedDate:existing?.listedDate??new Date().toISOString().slice(0,10),
      views:num(track.views),inquiries:num(track.inquiries),promoUntil:track.promoUntil||undefined,
      soldDate:status==="sold"?new Date().toISOString().slice(0,10):undefined};
    update({...data,listings:existing?data.listings.map(x=>x.id===l.id?l:x):[l,...data.listings]});
    const r=await syncListing(l);
    setMsg(r.error?`Saved locally; sync: ${r.error} (migration 006 may need applying)`:`Tracking saved for ${platform}.`);
  };
  const markSoldEverywhere=async()=>{
    if(!product)return;
    const next=data.listings.map(l=>l.productId===product.id?{...l,status:"sold",soldDate:new Date().toISOString().slice(0,10)}:l);
    update({...data,listings:next});
    for(const l of next.filter(l=>l.productId===product.id)) await syncListing(l);
    setMsg("All platform listings marked sold — remove/close them on each platform manually.");
  };
  const createDraft=async()=>{
    if(!draft.title.trim()){setMsg("Enter a title for the deal first.");return;}
    const p:Product={id:uid(),slug:slugify(draft.title)+"-"+uid().slice(0,4),title:draft.title,
      shortTitle:draft.title,category:draft.category,brand:"",condition:draft.condition,
      status:"testing",isPublished:false,summary:"",highlights:[],included:[],notes:[],images:[],
      purchaseCost:num(deal.buy),repairCost:num(deal.repairs),accessoriesCost:num(deal.accessories),
      transportCost:num(deal.transport),price:num(deal.local)||null,minimumPrice:cmp.local.minimumSellingPrice,
      expectedPrice:num(deal.local)||null,purchaseDate:new Date().toISOString().slice(0,10),
      costVerified:true,availabilityVerified:false,source:"deal_evaluator"};
    const purchase={id:uid(),productId:p.id,productTitle:p.title,date:p.purchaseDate!,cost:num(deal.buy),source:"deal_evaluator"};
    update({...data,products:[p,...data.products],purchases:[purchase,...data.purchases]});
    setProductId(p.id);
    const r=await syncProduct(p); if(!r.error) await syncPurchase(purchase);
    setMsg(r.error?`Draft saved locally; sync: ${r.error}`:"Draft created — add photos/checklist in Inventory, verify availability, then publish/list below. No re-entry: cost/price carried over.");
  };
  const recordSale=async()=>{
    if(!product||!num(sale.price)){setMsg("Select product and enter sale price.");return;}
    const costBasis=(product.purchaseCost??0)+(product.repairCost??0)+(product.accessoriesCost??0)+(product.transportCost??0)+(product.advertisingCost??0);
    const s={id:uid(),productId:product.id,productTitle:product.title,saleDate:new Date().toISOString().slice(0,10),
      platform:sale.platform,salePrice:num(sale.price),fees:num(sale.fees),shippingCost:num(sale.shipping),
      packagingCost:0,otherExpenses:0,costBasis};
    const sold={...product,status:"sold" as const,isPublished:false,soldDate:s.saleDate};
    const listings=data.listings.map(l=>l.productId===product.id?{...l,status:"sold",soldDate:s.saleDate}:l);
    update({...data,sales:[s,...data.sales],listings,products:data.products.map(x=>x.id===product.id?sold:x)});
    const r=await syncSale(s,sold);
    for(const l of listings.filter(l=>l.productId===product.id)) await syncListing(l);
    setMsg(r.error?`Sale saved locally; sync: ${r.error}`:`Sold — net ${money(s.salePrice-costBasis-s.fees-s.shippingCost)}. Inventory, listings, revenue/profit updated. Close external listings manually.`);
  };
  const field=(k:keyof typeof deal,label:string)=>(<label key={k} className="grid gap-1 text-sm font-medium">{label}
    <input className="input" inputMode="decimal" value={deal[k]} onChange={e=>setDeal({...deal,[k]:e.target.value})}/></label>);
  return (<div className="grid gap-6">
    <div><h1 className="text-2xl font-bold tracking-tight">Phase 3 Tools</h1>
    <p className="muted mt-1">Deal evaluator, listing generator, tracking, checklists, analytics. Advisory only — no auto-buy, posting, or messaging.</p>
    {msg&&<p className="mt-2 font-medium">{msg}</p>}</div>

    <section className="card p-5"><h2 className="text-lg font-bold">Verification queue ({a.unverifiedCount} pending)</h2>
      {data.products.filter(p=>p.status==="pending_verification").map(p=>(
        <p key={p.id} className="mt-2 text-sm"><b>{p.title}</b> — {p.price?money(p.price):"no price"} ·
        blockers: {publishBlockers(p).join(", ")||"none"} · photos: {p.images.length}</p>))}
      {!a.unverifiedCount&&<p className="muted mt-2 text-sm">Nothing pending verification.</p>}</section>

    <section className="card p-5"><h2 className="text-lg font-bold">Deal evaluator — local vs online</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {field("buy","Buy price $")}{field("local","Local resale $")}{field("online","Online resale $")}
        {field("repairs","Repairs $")}{field("accessories","Accessories $")}{field("transport","Transport $")}
        {field("shipping","Shipping $")}{field("target","Target profit $")}</div>
      <div className="mt-4 grid gap-2 text-sm md:grid-cols-3">
        <p>Local net <b>{money(cmp.local.estimatedProfit)}</b> · ROI {cmp.local.roiPercent?.toFixed(0)??"—"}% · margin {cmp.local.marginPercent?.toFixed(0)??"—"}%</p>
        <p>eBay est. net <b>{money(cmp.ebay.profit)}</b> (fees {money(cmp.ebay.fee)})</p>
        <p>Max buy <b>{money(cmp.local.maxBuyPrice)}</b> · min sell {money(cmp.local.minimumSellingPrice)} · better: <b>{cmp.better}</b> · verdict {cmp.local.verdict}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input className="input" placeholder="Device title (e.g. iPhone 16 Pro Max 256GB)" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/>
        <select className="input" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        <select className="input" value={draft.condition} onChange={e=>setDraft({...draft,condition:e.target.value})}>{["Like New","Excellent","Good","Fair","For Parts"].map(c=><option key={c}>{c}</option>)}</select>
        <button className="btn btn-sm" onClick={createDraft}>Purchase → create inventory draft</button>
      </div></section>

    <section className="card p-5"><h2 className="text-lg font-bold">Listing generator + tracking</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <select className="input" value={product?.id??""} onChange={e=>setProductId(e.target.value)}>
          {data.products.map(p=><option key={p.id} value={p.id}>{p.title} ({p.status})</option>)}</select>
        <select className="input" value={platform} onChange={e=>setPlatform(e.target.value as ListingPlatform)}>
          {PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <select className="input" value={lang} onChange={e=>setLang(e.target.value as "en"|"es")}>
          <option value="en">English</option><option value="es">Español</option></select></div>
      {listing&&product&&(<>
        <p className="mt-3 font-semibold">{listing.title}</p>
        <p className="text-sm">Suggested {money(listing.suggestedPrice)} — {listing.priceNote}</p>
        <textarea className="input mt-2 min-h-40 w-full" readOnly value={listing.description}/>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn btn-sm" onClick={()=>copy(`${listing.title}\n${money(listing.suggestedPrice)}\n\n${listing.description}`)}>Copy listing</button>
          {product.images.map((src,i)=>(<a key={i} className="btn-ghost btn-sm" href={src} download target="_blank" rel="noreferrer">Photo {i+1}</a>))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="grid gap-1 text-sm">Listing URL<input className="input" value={track.url} onChange={e=>setTrack({...track,url:e.target.value})}/></label>
          <label className="grid gap-1 text-sm">Views<input className="input" inputMode="numeric" value={track.views} onChange={e=>setTrack({...track,views:e.target.value})}/></label>
          <label className="grid gap-1 text-sm">Inquiries<input className="input" inputMode="numeric" value={track.inquiries} onChange={e=>setTrack({...track,inquiries:e.target.value})}/></label>
          <label className="grid gap-1 text-sm">Promo until<input className="input" type="date" value={track.promoUntil} onChange={e=>setTrack({...track,promoUntil:e.target.value})}/></label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-sm" onClick={()=>saveTracking()}>Save tracking</button>
          <button className="btn-ghost btn-sm" onClick={markSoldEverywhere}>Mark sold on all platforms</button></div>
        {data.listings.filter(l=>l.productId===product.id).map(l=>(
          <p key={l.id} className="mt-2 text-sm">{l.channel}: {l.status} · {l.listedDate} · views {l.views??0} · inquiries {l.inquiries??0}{l.promoUntil?` · promo to ${l.promoUntil}`:""}{l.url?<> · <a className="underline" href={l.url} target="_blank" rel="noreferrer">open</a></>:""}</p>))}
      </>)}</section>

    {product&&<section className="card p-5"><h2 className="text-lg font-bold">Testing checklist — {product.category}</h2>
      <div className="mt-3 grid gap-2 md:grid-cols-2">{checklistFor(product.category).map(item=>(
        <label key={item} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!checks[product.id+item]}
            onChange={e=>setChecks({...checks,[product.id+item]:e.target.checked})}/>{item}</label>))}</div>
      <button className="btn btn-sm mt-3" onClick={()=>copy(checklistFor(product.category)
        .map(i=>`${checks[product.id+i]?"✓":"○"} ${i}`).join("\n"))}>Copy results for testing notes</button></section>}

    <section className="card p-5"><h2 className="text-lg font-bold">Record sale (selected product)</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <input className="input" inputMode="decimal" placeholder="Sale price $" value={sale.price} onChange={e=>setSale({...sale,price:e.target.value})}/>
        <select className="input" value={sale.platform} onChange={e=>setSale({...sale,platform:e.target.value})}>
          {["local","Facebook Marketplace","OfferUp","eBay","Swappa","Website"].map(p=><option key={p}>{p}</option>)}</select>
        <input className="input" inputMode="decimal" placeholder="Fees $" value={sale.fees} onChange={e=>setSale({...sale,fees:e.target.value})}/>
        <input className="input" inputMode="decimal" placeholder="Shipping $" value={sale.shipping} onChange={e=>setSale({...sale,shipping:e.target.value})}/>
        <button className="btn btn-sm" onClick={recordSale}>Record sale → update everything</button>
      </div></section>

    <section className="card p-5"><h2 className="text-lg font-bold">Analytics</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {periods.map(p=>(<div key={p.label}><p className="faint text-xs font-bold uppercase">{p.label}</p>
          <p className="text-xl font-bold">{money(p.net)}</p><p className="text-sm">{p.salesCount} sales · rev {money(p.revenue)}</p></div>))}
      </div>
      <p className="mt-3 text-sm">Capital tied (verified): <b>{money(a.capitalTied)}</b> · avg days to sell: {a.avgDaysToSell?.toFixed(0)??"—"} ·
      ad spend {money(a.adTotal)} · cost/inquiry {a.costPerInquiry?money(a.costPerInquiry):"—"} · cost/sale {a.costPerSale?money(a.costPerSale):"—"}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2 text-sm">
        <div><b>By category</b>{a.byCategory.map(([k,v])=><p key={k}>{k}: {v.count} sales, net {money(v.net)}</p>)}</div>
        <div><b>By platform</b>{a.byPlatform.map(([k,v])=><p key={k}>{k}: {v.count} sales, net {money(v.net)}</p>)}</div>
        <div><b>Slow inventory (14d+)</b>{a.slow.map(s=><p key={s.title}>{s.title} — {s.days}d · {s.action}</p>)}{!a.slow.length&&<p>None.</p>}</div>
        <div><b>Referrals</b>{a.referrals.map(([k,v])=><p key={k}>{k}: {v}</p>)}</div>
      </div></section>

    <section className="card p-5"><h2 className="text-lg font-bold">Consented follow-ups ({a.followUps.length})</h2>
      {a.followUps.map(c=><p key={c.id} className="mt-2 text-sm"><b>{c.name}</b> · {c.status} · {c.interests??""} · via {c.referralSource??"unknown"} — contact manually only, consent on file.</p>)}
      {!a.followUps.length&&<p className="muted mt-2 text-sm">No consented follow-ups pending.</p>}</section>
  </div>);
}
