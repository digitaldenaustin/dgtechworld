"use client";
import {austinDate} from "@/lib/operations";
import {OrganicReach} from "@/components/OrganicReach";
import {FollowUp} from "@/components/FollowUp";
import {isOpenInquiry} from "@/lib/operations";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAdminData, uid, syncAdSpend, syncCampaign, syncProduct, syncRequest, financialIncomplete, publishBlockers, syncInquiryStatus } from "@/lib/store";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { money } from "@/lib/calc";
import { CATEGORIES, type MarketingCampaign } from "@/lib/types";
import { REEL_TEMPLATES, CONTENT_PLATFORMS, CONTENT_DRAFTS_STORAGE_KEY,
  draftFromProduct, draftStale, draftToRow, rowToDraft, parseStoredDrafts,
  mergeDrafts, contentCalendar30, weeklyReport, utmLink,
  type ContentDraft } from "@/lib/phase7";
import { MARKETING_PLATFORMS, budgetSimulation, campaignMetrics, diagnoseListings,
  matchRequests, metricsByPlatform, promoComparison, referralSummary,
  socialCaption, weeklyCalendar, type DeviceRequest } from "@/lib/phase4";

const num=(v:string)=>{const n=Number(v);return Number.isFinite(n)?n:0;};
const pct=(v:number|null)=>v==null?"—":`${(v*100).toFixed(1)}%`;
const Section=({t,children}:{t:string;children:React.ReactNode})=>(
  <section className="card p-5"><h2 className="text-lg font-bold tracking-tight">{t}</h2>
  <div className="mt-3 grid gap-3">{children}</div></section>);

export default function MarketingPage(){
  const {data,update,ready,source}=useAdminData();
  const [msg,setMsg]=useState("");const[photoUrls,setPhotoUrls]=useState<Record<string,string>>({});const[lightbox,setLightbox]=useState<{url:string;name:string}|null>(null);const[zoom,setZoom]=useState(false);useEffect(()=>{const paths=[...new Set(data.inquiries.flatMap(i=>i.photos??[]))];if(!paths.length||!supabaseConfigured())return;const out:Record<string,string>={};paths.filter(p=>p.startsWith("http")).forEach(p=>out[p]=p);const rel=paths.filter(p=>!p.startsWith("http"));if(!rel.length){setPhotoUrls(out);return;}(createClient() as NonNullable<ReturnType<typeof createClient>>).storage.from("sell-submissions").createSignedUrls(rel,3600).then(({data:signed})=>{(signed??[]).forEach((s,idx)=>{if(s.signedUrl)out[rel[idx]]=s.signedUrl;});setPhotoUrls(out);});},[data.inquiries]);
  const [camp,setCamp]=useState({name:"",platform:"Facebook",objective:"Qualified inquiries",budget:"0",status:"planned"});
  const [spend,setSpend]=useState({platform:"Facebook",campaign:"",amount:"",impressions:"",clicks:"",inquiries:"",conversions:"",revenue:""});
  const [sim,setSim]=useState({profit:"100",inqRate:"20",clickRate:"5",cpc:"1.50"});
  const [productId,setProductId]=useState(""); const [lang,setLang]=useState<"en"|"es">("en");
  const [format,setFormat]=useState<"post"|"story"|"promo">("post");
  const [req,setReq]=useState({name:"",contact:"",wanted:"",category:"Phones",maxPrice:"",consent:false,restock:true,priceDrop:false});
  const [drafts,setDrafts]=useState<ContentDraft[]>([]);
  const [draftStore,setDraftStore]=useState("Loading saved drafts…");
  const draftsLoaded=useRef(false);
  const [draftPlatform,setDraftPlatform]=useState<string>("Facebook Page");
  const [draftFormat,setDraftFormat]=useState("post");
  const [costs,setCosts]=useState<Record<string,string>>({});
  const [imp,setImp]=useState({productId:"",fbUrl:"",imageUrls:"",views:"",inquiries:""});
  const product=data.products.find(p=>p.id===productId)??data.products.find(p=>p.isPublished)??data.products[0];
  const overall=useMemo(()=>campaignMetrics(data.ads),[data.ads]);
  const byPlatform=useMemo(()=>metricsByPlatform(data.ads),[data.ads]);
  const diagnoses=useMemo(()=>diagnoseListings(data.listings,data.products,data.sales),[data]);
  const matches=useMemo(()=>matchRequests(data.requests,data.products),[data]);
  const referrals=useMemo(()=>referralSummary(data.customers,data.sales),[data]);
  const calendar=useMemo(()=>weeklyCalendar(data.products),[data.products]);
  /* Draft persistence: Supabase content_drafts (migration 013) is the source
     of truth; localStorage mirrors every change and is the fallback when the
     table is unavailable, so approved/scheduled drafts survive reload. */
  useEffect(()=>{ let cancelled=false;
    (async()=>{ const local=parseStoredDrafts(
        localStorage.getItem(CONTENT_DRAFTS_STORAGE_KEY));
      const sb=supabaseConfigured()?createClient():null;
      if(!sb){ if(!cancelled){ setDrafts(local); draftsLoaded.current=true;
        setDraftStore("Supabase not configured — drafts saved in this browser only (localStorage)."); } return; }
      const {data:rows,error}=await sb.from("content_drafts" as never)
        .select("*").order("created_at",{ascending:false});
      if(cancelled) return;
      if(error){ setDrafts(local); draftsLoaded.current=true;
        setDraftStore(`Supabase drafts unavailable (${error.message}; migration 013 may not be applied) — drafts saved in this browser only (localStorage).`);
        return; }
      const merged=mergeDrafts((rows??[]).map(r=>rowToDraft(r as Record<string,unknown>)),local);
      setDrafts(merged); draftsLoaded.current=true;
      setDraftStore("Drafts saved in Supabase (content_drafts) and mirrored in this browser.");
      if(merged.length) await sb.from("content_drafts" as never)
        .upsert(merged.map(draftToRow) as never);
    })(); return ()=>{cancelled=true;}; },[]);
  useEffect(()=>{ if(!draftsLoaded.current) return;
    localStorage.setItem(CONTENT_DRAFTS_STORAGE_KEY,JSON.stringify(drafts));
    const sb=supabaseConfigured()?createClient():null; if(!sb||!drafts.length) return;
    const t=setTimeout(async()=>{ const {error}=await sb
      .from("content_drafts" as never).upsert(drafts.map(draftToRow) as never);
      setDraftStore(error
        ?`Supabase save failed (${error.message}) — drafts saved in this browser only (localStorage).`
        :"Drafts saved in Supabase (content_drafts) and mirrored in this browser."); },600);
    return ()=>clearTimeout(t); },[drafts]);
  const incomplete=data.products.filter(p=>financialIncomplete(p)&&p.status!=="sold"&&!p.isTestData);
  if(!ready) return <p className="muted">Loading…</p>;
  const copy=async(t:string)=>{try{await navigator.clipboard.writeText(t);setMsg("Copied.");}catch{setMsg("Copy failed.");}};

  const addCampaign=async()=>{ if(!camp.name.trim()){setMsg("Name the campaign.");return;}
    const c:MarketingCampaign={id:uid(),name:camp.name,platform:camp.platform,objective:camp.objective,
      status:camp.status,plannedBudget:num(camp.budget),startDate:austinDate()};
    update({...data,campaigns:[c,...data.campaigns]});
    const r=await syncCampaign(c);
    setMsg(r.error?`Campaign saved locally; sync: ${r.error} (migration 007 may need applying)`:"Campaign planned — not activated. Activation/spend needs owner approval."); };
  const addSpend=async()=>{ const a={id:uid(),date:austinDate(),platform:spend.platform,
      campaign:spend.campaign||undefined,amount:num(spend.amount),impressions:num(spend.impressions),
      clicks:num(spend.clicks),qualifiedInquiries:num(spend.inquiries),salesAttributed:num(spend.conversions),
      revenueAttributed:num(spend.revenue)};
    update({...data,ads:[a,...data.ads]}); const r=await syncAdSpend(a);
    setMsg(r.error?`Saved locally; sync: ${r.error}`:"Performance recorded."); };
  const addRequest=async()=>{ if(!req.name.trim()||!req.wanted.trim()){setMsg("Customer + wanted device required.");return;}
    const r:DeviceRequest={id:uid(),customerName:req.name,contact:req.contact||undefined,wanted:req.wanted,
      category:req.category,maxPrice:req.maxPrice?num(req.maxPrice):null,consent:req.consent,
      notifyRestock:req.restock,notifyPriceDrop:req.priceDrop,status:"open"};
    const res=await syncRequest(r);
    if(res.error){setMsg(res.error);return;}
    update({...data,requests:[{...r,id:res.id??r.id},...data.requests]});
    setMsg("Wanted-device request saved. Notifications are prepared only — never sent without consent + approval."); };
  const saveCost=async(id:string)=>{ const p=data.products.find(x=>x.id===id); if(!p)return;
    const v=costs[id]; if(v==null||v===""){setMsg("Enter the actual purchase cost.");return;}
    const next={...p,purchaseCost:num(v),costVerified:true};
    update({...data,products:data.products.map(x=>x.id===id?next:x)});
    const r=await syncProduct(next);
    setMsg(r.error?`Saved locally; sync: ${r.error}`:`Cost verified for ${p.title} — financials now complete.`); };
  const publishReady=async(id:string)=>{ const p=data.products.find(x=>x.id===id); if(!p)return;
    const blockers=publishBlockers(p);
    if(blockers.length){setMsg(`Cannot publish yet: ${blockers.join(", ")}.`);return;}
    const next={...p,isPublished:true};
    update({...data,products:data.products.map(x=>x.id===id?next:x)});
    const r=await syncProduct(next);
    setMsg(r.error?`Saved locally; sync: ${r.error}`:`Published on development storefront${financialIncomplete(p)?" (cost unknown — flagged, profit excluded)":""}.`); };

  /* Import exact-item photos from URLs/files into secure storage, preserving
     the Facebook reference + metrics. No manual re-entry of product data. */
  const importPhotos=async(files:FileList|null)=>{
    const p=data.products.find(x=>x.id===(imp.productId||product?.id)); if(!p){setMsg("Select a product.");return;}
    if(!supabaseConfigured()){setMsg("Supabase not configured — import needs secure storage.");return;}
    const sb=createClient(); if(!sb)return;
    const blobs:{blob:Blob;name:string}[]=[];
    if(files) for(const f of Array.from(files)) blobs.push({blob:f,name:f.name});
    for(const url of imp.imageUrls.split(/\s+/).filter(Boolean)){
      try{ const res=await fetch(url); if(!res.ok) throw new Error(String(res.status));
        blobs.push({blob:await res.blob(),name:url.split("/").pop()?.split("?")[0]||"photo.jpg"}); }
      catch{ setMsg(`Could not fetch ${url} (CORS/expired link) — download it and use file import instead. Other photos continue.`); }
    }
    if(!blobs.length){setMsg("No photos fetched — paste image URLs or choose files.");return;}
    const paths:string[]=[];
    for(const [i,b] of blobs.entries()){
      if(b.blob.size>10*1024*1024){setMsg("Skipped a photo over 10MB.");continue;}
      const ext=(b.name.match(/\.(jpe?g|png|webp|heic)$/i)?.[1]||"jpg").toLowerCase();
      const path=`${p.id}/import-${Date.now()}-${i}.${ext}`;
      const {error}=await sb.storage.from("product-images").upload(path,b.blob,{contentType:b.blob.type||undefined});
      if(error){setMsg(`Upload failed: ${error.message}`);return;}
      paths.push(path);
    }
    const next={...p,images:[...p.images,...paths],imagePaths:[...(p.imagePaths??[]),...paths],
      externalListingUrl:imp.fbUrl||p.externalListingUrl};
    const listing=data.listings.find(l=>l.productId===p.id&&/facebook/i.test(l.channel));
    const listings=listing?data.listings.map(l=>l.id===listing.id?{...l,url:imp.fbUrl||l.url,
        views:imp.views?num(imp.views):l.views,inquiries:imp.inquiries?num(imp.inquiries):l.inquiries}:l)
      : imp.fbUrl?[{id:uid(),productId:p.id,channel:"Facebook Marketplace",url:imp.fbUrl,status:"active",
        views:num(imp.views),inquiries:num(imp.inquiries)},...data.listings]:data.listings;
    update({...data,products:data.products.map(x=>x.id===p.id?next:x),listings});
    const r=await syncProduct(next);
    setMsg(r.error?`Photos in storage; sync: ${r.error}`:`Imported ${paths.length} exact-item photo(s) to secure storage for ${p.title}; Facebook reference/metrics preserved. Review, then publish.`);
  };

  /* Downloadable promo graphic: canvas 1080x1080 (post) / 1080x1920 (story)
     using the actual inventory photo. */
  const downloadGraphic=async()=>{
    if(!product)return;
    const story=format==="story", W=1080, H=story?1920:1080;
    const c=document.createElement("canvas"); c.width=W; c.height=H;
    const x=c.getContext("2d"); if(!x)return;
    x.fillStyle="#0b0f16"; x.fillRect(0,0,W,H);
    const imgUrl=product.images[0];
    if(imgUrl){ try{ const img=new Image(); img.crossOrigin="anonymous";
      await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=imgUrl;});
      const scale=Math.max(W/img.width,(H*0.68)/img.height);
      x.drawImage(img,(W-img.width*scale)/2,0,img.width*scale,img.height*scale);
    }catch{ setMsg("Photo could not be drawn (CORS) — graphic generated without photo."); } }
    x.fillStyle="rgba(11,15,22,.92)"; x.fillRect(0,H*0.66,W,H*0.34);
    x.fillStyle="#f5b301"; x.font="700 34px system-ui"; x.fillText("DIGITALDEN",48,H*0.71);
    x.fillStyle="#fff"; x.font="800 54px system-ui";
    x.fillText(product.title.slice(0,34),48,H*0.77);
    x.font="800 72px system-ui"; x.fillStyle="#60a5fa";
    x.fillText(product.price!=null?`$${product.price}`:"Message for price",48,H*0.845);
    x.fillStyle="#cbd5e1"; x.font="500 32px system-ui";
    x.fillText(lang==="es"?"Probado · Recogida en Austin (60 millas)":"Tested · Austin pickup within 60 miles",48,H*0.895);
    x.fillText(lang==="es"?"Inspecciona antes de pagar · Efectivo":"Inspect before paying · Cash",48,H*0.935);
    const a=document.createElement("a");
    a.download=`${product.slug}-${format}-${lang}.png`; a.href=c.toDataURL("image/png"); a.click();
    setMsg("Graphic downloaded — publish manually after owner approval.");
  };

  return (<div className="grid grid-cols-1 min-w-0 gap-5 [overflow-wrap:anywhere] [&_.grid]:min-w-0 [&_select]:min-w-0 [&_input]:min-w-0 [&_textarea]:min-w-0">
    <div><h1 className="text-2xl font-bold tracking-tight">Marketing command center</h1>
      <p className="muted text-sm">Planning/tracking only — no ads activated, messages sent, profiles created or listings published without owner approval. Source: {source}.</p>
      {msg&&<p className="chip chip-brand mt-2" role="status">{msg}</p>}</div>

    <Section t={`Quick-edit costs — financially incomplete (${incomplete.length})`}>
      <p className="muted text-sm">Unknown cost never counts as $0 profit and is excluded from confirmed totals. Publication is allowed once customer details/photos are verified.</p>
      {incomplete.length===0&&<p className="muted">All active inventory has verified costs.</p>}
      {incomplete.map(p=>(<div key={p.id} className="flex flex-wrap items-center gap-2">
        <span className="min-w-48 flex-1 font-medium">{p.title} <span className="chip chip-warning">cost unknown</span>
          <span className="faint block text-sm">{p.status} · {p.price!=null?money(p.price):"no price"} · {p.images.length} photo(s){publishBlockers(p).length?` · blockers: ${publishBlockers(p).join(", ")}`:" · publishable"}</span></span>
        <input className="input !w-32" inputMode="decimal" placeholder="Actual cost $" aria-label={`Cost for ${p.title}`}
          value={costs[p.id]??""} onChange={e=>setCosts({...costs,[p.id]:e.target.value})}/>
        <button className="btn btn-sm" onClick={()=>saveCost(p.id)}>Save cost</button>
        <button className="btn-ghost btn-sm" onClick={()=>publishReady(p.id)}>Publish (dev)</button>
      </div>))}
    </Section>

    <Section t="Import photos / Facebook reference (no re-entry)">
      <div className="grid gap-2 sm:grid-cols-2">
        <select className="input" aria-label="Product" value={imp.productId||product?.id||""}
          onChange={e=>setImp({...imp,productId:e.target.value})}>
          {data.products.filter(p=>!p.isTestData).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <input className="input" placeholder="Facebook listing URL (reference)" value={imp.fbUrl}
          onChange={e=>setImp({...imp,fbUrl:e.target.value})}/>
        <textarea className="input sm:col-span-2" rows={3} placeholder="Exact-item image URLs, one per line (if fetch blocked, download then use files below)"
          value={imp.imageUrls} onChange={e=>setImp({...imp,imageUrls:e.target.value})}/>
        <input className="input" inputMode="numeric" placeholder="FB views" value={imp.views} onChange={e=>setImp({...imp,views:e.target.value})}/>
        <input className="input" inputMode="numeric" placeholder="FB inquiries" value={imp.inquiries} onChange={e=>setImp({...imp,inquiries:e.target.value})}/>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={()=>importPhotos(null)}>Import from URLs</button>
        <label className="btn-ghost btn-sm cursor-pointer">Import files
          <input type="file" accept="image/*" multiple className="hidden"
            onChange={e=>importPhotos(e.target.files)}/></label>
      </div>
      <p className="faint text-sm">Uploads go to the private product-images bucket (admin RLS); photos become public only for published products.</p>
    </Section>

    <OrganicReach inquiries={data.inquiries}/>
    <Section t="Campaign planning & performance">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {[["Spend",money(overall.spend)],["Impressions",overall.impressions],["Clicks",overall.clicks],
          ["Inquiries",overall.inquiries],["Conversions",overall.conversions],["CTR",pct(overall.ctr)],
          ["Cost / inquiry",overall.costPerInquiry==null?"—":money(overall.costPerInquiry)],
          ["CPA",overall.cpa==null?"—":money(overall.cpa)],["ROI",pct(overall.roi)]]
          .map(([k,v])=>(<div key={k} className="rounded-2xl bg-[var(--surface-2)] p-3">
            <span className="faint block text-[13px] font-semibold">{k}</span><b className="text-lg">{v}</b></div>))}
      </div>
      {byPlatform.map(x=>(<p key={x.platform} className="text-sm"><b>{x.platform}</b> — spend {money(x.metrics.spend)},
        clicks {x.metrics.clicks}, inquiries {x.metrics.inquiries}, conversions {x.metrics.conversions},
        cost/inquiry {x.metrics.costPerInquiry==null?"—":money(x.metrics.costPerInquiry)}, ROI {pct(x.metrics.roi)}</p>))}
      <div className="grid gap-2 sm:grid-cols-3">
        <input className="input" placeholder="Campaign name" value={camp.name} onChange={e=>setCamp({...camp,name:e.target.value})}/>
        <select className="input" aria-label="Platform" value={camp.platform} onChange={e=>setCamp({...camp,platform:e.target.value})}>
          {MARKETING_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <input className="input" inputMode="decimal" placeholder="Planned budget $" value={camp.budget} onChange={e=>setCamp({...camp,budget:e.target.value})}/>
      </div>
      <button className="btn btn-sm w-fit" onClick={addCampaign}>Plan campaign</button>
      {data.campaigns.map(c=>(<p key={c.id} className="text-sm"><b>{c.name}</b> · {c.platform} · {c.status} · planned {money(c.plannedBudget)} · {c.objective}</p>))}
      <div className="grid gap-2 sm:grid-cols-4">
        <select className="input" aria-label="Spend platform" value={spend.platform} onChange={e=>setSpend({...spend,platform:e.target.value})}>
          {MARKETING_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        {[["amount","Spend $"],["impressions","Impressions"],["clicks","Clicks"],["inquiries","Inquiries"],["conversions","Conversions"],["revenue","Revenue $"]]
          .map(([k,label])=>(<input key={k} className="input" inputMode="decimal" placeholder={label}
            value={(spend as Record<string,string>)[k]} onChange={e=>setSpend({...spend,[k]:e.target.value})}/>))}
      </div>
      <button className="btn-ghost btn-sm w-fit" onClick={addSpend}>Record performance</button>
    </Section>

    <Section t="Budget simulator (assumptions, not guarantees)">
      <div className="grid gap-2 sm:grid-cols-4">
        {[["profit","Avg profit / sale $"],["inqRate","Inquiry→sale %"],["clickRate","Click→inquiry %"],["cpc","Cost / click $"]]
          .map(([k,label])=>(<label key={k} className="text-sm font-medium">{label}
            <input className="input mt-1" inputMode="decimal" value={(sim as Record<string,string>)[k]}
              onChange={e=>setSim({...sim,[k]:e.target.value})}/></label>))}
      </div>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left">
        {["Budget","Est. clicks","Inquiries","Sales","Break-even sales","Net profit","ROI"].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{[50,100,150,300].map(b=>{const s=budgetSimulation(b,{avgProfitPerSale:num(sim.profit),
          inquiryToSaleRate:num(sim.inqRate)/100,clickToInquiryRate:num(sim.clickRate)/100,costPerClick:num(sim.cpc)});
          return <tr key={b} className="border-t"><td className="p-2 font-bold">{money(b)}</td>
            <td className="p-2">{s.clicks.toFixed(0)}</td><td className="p-2">{s.inquiries.toFixed(1)}</td>
            <td className="p-2">{s.sales.toFixed(2)}</td><td className="p-2">{s.breakEvenSales?.toFixed(2)??"—"}</td>
            <td className="p-2">{money(s.netProfit)}</td><td className="p-2">{pct(s.roi)}</td></tr>;})}
        </tbody></table></div>
      <p className="faint text-sm">Estimates from your editable assumptions only. No result is guaranteed; validate with a small approved test and real inquiry tracking.</p>
    </Section>

    <Section t="Social content generator (actual inventory photos)">
      <div className="grid gap-2 sm:grid-cols-3">
        <select className="input" aria-label="Product" value={product?.id??""} onChange={e=>setProductId(e.target.value)}>
          {data.products.filter(p=>!p.isTestData).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>
        <select className="input" aria-label="Format" value={format} onChange={e=>setFormat(e.target.value as typeof format)}>
          <option value="post">Facebook post 1080×1080</option><option value="story">Story 1080×1920</option><option value="promo">Promo graphic</option></select>
        <select className="input" aria-label="Language" value={lang} onChange={e=>setLang(e.target.value as "en"|"es")}>
          <option value="en">English</option><option value="es">Español</option></select>
      </div>
      {product&&<><textarea className="input" rows={6} readOnly value={socialCaption(product,lang,format)}/>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={()=>copy(socialCaption(product,lang,format))}>Copy caption</button>
        <button className="btn-ghost btn-sm" onClick={downloadGraphic}>Download graphic PNG</button>
      </div></>}
      <div className="grid gap-1">{calendar.map(d=>(<p key={d.day} className="text-sm">
        <b>{d.day}</b> — {d.kind}{d.product?`: ${d.product.title}`:""} <span className="faint">{d.note}</span></p>))}</div>
    </Section>

    {lightbox&&<div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" role="dialog" aria-label="Sell photo fullscreen"><div className="mb-3 flex flex-wrap gap-2"><button className="btn-ghost" onClick={(e)=>{e.currentTarget.closest("div")?.parentElement?.requestFullscreen?.();}}>Fullscreen</button><button className="btn-ghost" onClick={()=>setZoom(z=>!z)}>{zoom?"Zoom out":"Zoom in"}</button><a className="btn-ghost" href={`${lightbox.url}&download=${lightbox.name}`} download={lightbox.name} target="_blank" rel="noreferrer">Download</a><button className="btn" onClick={()=>setLightbox(null)}>Close</button></div><div className="flex-1 overflow-auto" onClick={()=>setZoom(z=>!z)}><img src={lightbox.url} alt="Sell submission photo" className={zoom?"max-w-none w-[200%]":"mx-auto max-h-full max-w-full object-contain"}/></div></div>}<Section t={`Inquiry inbox (${data.inquiries.length}) — ${data.inquiries.filter(i=>!i.status||i.status==="new").length} unread`}><span id="inquiry-inbox"/>
      {data.inquiries.length===0&&<p className="muted">No website sell/pickup submissions loaded (admin sign-in + Supabase required).</p>}
      {[...data.inquiries].sort((a,b)=>Number(isOpenInquiry(b))-Number(isOpenInquiry(a))).map(i=>(<div id={`inquiry-${i.id}`} key={i.id} className="rounded-2xl bg-[var(--surface-2)] p-3 text-sm">
        <b>{i.kind==="sell"?"Sell":"Pickup"}</b> · {i.subject} · <span className="chip">{i.status}</span>
        <span className="block">{i.name} {i.email??""} {i.phone??""}</span>
        {i.message&&<span className="muted block">{i.message}</span>}{!!i.photos?.length&&<div className="mt-2"><p className="text-xs font-bold">Sell photos ({i.photos.length})</p><div className="mt-1 flex flex-wrap gap-2">{i.photos.map((p,idx)=>photoUrls[p]?<button key={p} type="button" aria-label={`Open sell photo ${idx+1} fullscreen`} onClick={()=>{setLightbox({url:photoUrls[p],name:`sell-photo-${idx+1}.jpg`});setZoom(false);}}><img src={photoUrls[p]} alt="Sell submission" className="h-20 w-20 rounded-xl object-cover"/></button>:<span key={p} className="chip">Photo {idx+1} loading</span>)}</div></div>}
        <span className="faint block">{i.createdAt?new Date(i.createdAt).toLocaleString():""}</span><div className="mt-2 flex flex-wrap items-center gap-2"><FollowUp item={i} onSave={async status=>{
          const result=await syncInquiryStatus(i.kind,i.id,status);
          if(result.error)return result.error;
          update({...data,inquiries:data.inquiries.map(x=>x.id===i.id&&x.kind===i.kind?{...x,status}:x)});
          return null;
        }}/>{i.email&&<a className="btn-ghost btn-sm" href={`mailto:${i.email}?subject=${encodeURIComponent(`Re: ${i.subject}`)}`}>Reply by email</a>}{i.phone&&<><a className="btn-ghost btn-sm" href={`tel:${i.phone}`}>Call</a><a className="btn-ghost btn-sm" href={`/admin/reply/${i.id}`}>Text reply</a></>}</div></div>))}
    </Section>

    <div id="wanted" className="scroll-mt-24"/>
    <Section t="Wanted devices, matching & consent workflows">
      <div className="grid gap-2 sm:grid-cols-3">
        <input className="input" placeholder="Customer name" value={req.name} onChange={e=>setReq({...req,name:e.target.value})}/>
        <input className="input" placeholder="Contact (email/phone)" value={req.contact} onChange={e=>setReq({...req,contact:e.target.value})}/>
        <input className="input" placeholder="Wanted device" value={req.wanted} onChange={e=>setReq({...req,wanted:e.target.value})}/>
        <select className="input" aria-label="Category" value={req.category} onChange={e=>setReq({...req,category:e.target.value})}>
          {CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        <input className="input" inputMode="decimal" placeholder="Max price $" value={req.maxPrice} onChange={e=>setReq({...req,maxPrice:e.target.value})}/>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label><input type="checkbox" checked={req.consent} onChange={e=>setReq({...req,consent:e.target.checked})}/> Consent to contact</label>
        <label><input type="checkbox" checked={req.restock} onChange={e=>setReq({...req,restock:e.target.checked})}/> Restock alerts</label>
        <label><input type="checkbox" checked={req.priceDrop} onChange={e=>setReq({...req,priceDrop:e.target.checked})}/> Price-drop alerts</label>
      </div>
      <button className="btn btn-sm w-fit" onClick={addRequest}>Save request</button>
      {matches.map(m=>(<div key={m.request.id} className="text-sm">
        <b>{m.request.customerName}</b> wants {m.request.wanted}
        <div className="break-words">{m.request.maxPrice!=null && <strong>Budget {money(m.request.maxPrice)} · </strong>}
          {m.request.notes} {m.request.consent && m.request.contact}</div>
        <button className="btn-ghost btn-sm" onClick={async()=>{
          const closed={...m.request,status:"closed"};
          const result=await syncRequest(closed);
          if(result.error){setMsg(result.error);return;}
          update({...data,requests:data.requests.map(r=>r.id===closed.id?closed:r)});
        }}>Close request</button>
        {m.matches.length?` — matches: ${m.matches.map(p=>`${p.title} (${p.price!=null?money(p.price):"—"})`).join(", ")}`:" — no current match"}
        {m.notifyReady&&<span className="chip chip-success ml-2">notification ready (prepare only, do not send without approval)</span>}
        {!m.request.consent&&<span className="chip chip-warning ml-2">no consent — do not contact</span>}
      </div>))}
      <p className="text-sm">Referral sources: {referrals.sources.map(s=>`${s.source} (${s.count})`).join(", ")||"none yet"} ·
        Repeat customers: {referrals.repeatCustomers.map(r=>`${r.name} (${r.sales} sales)`).join(", ")||"none yet"} ·
        Consented contacts: {referrals.consented}</p>
    </Section>


    <Section t="Phase 7 publishing center (approval-gated, manual upload)">
      <p className="chip chip-brand">{draftStore}</p>
      <p className="muted text-sm">Generate drafts from live inventory, approve/schedule, download caption + asset, upload manually in Meta Business Suite. No auto-posting until official Graph API permissions are granted and approved. Stale drafts (sold/unpublished/price changed) are flagged and must not publish.</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <select className="input" aria-label="Draft platform" value={draftPlatform} onChange={e=>setDraftPlatform(e.target.value)}>
          {CONTENT_PLATFORMS.map(p=><option key={p}>{p}</option>)}</select>
        <select className="input" aria-label="Draft format" value={draftFormat} onChange={e=>setDraftFormat(e.target.value)}>
          {["post","story","reel","carousel"].map(p=><option key={p}>{p}</option>)}</select>
        <button className="btn btn-sm" onClick={()=>{ if(!product)return;
          const d=draftFromProduct(product,draftPlatform,draftFormat,lang);
          setDrafts(prev=>[d,...prev.filter(x=>x.id!==d.id)]);
          setMsg("Draft created (duplicate-safe id). Approve before any external publishing."); }}>Create draft from selected product</button>
      </div>
      {product&&<p className="text-sm">UTM link: <code>{utmLink(product.slug,draftPlatform)}</code></p>}
      {drafts.map(d=>(<div key={d.id} className="rounded-2xl bg-[var(--surface-2)] p-3 text-sm">
        <b>{d.platform} · {d.format} · {d.language.toUpperCase()}</b> <span className="chip">{d.status}</span>
        {draftStale(d,data.products)&&<span className="chip chip-warning ml-2">STALE — do not publish</span>}
        <span className="block faint">Asset: {d.assetName} · price at creation {d.priceAtCreation!=null?money(d.priceAtCreation):"—"}{d.scheduledFor?` · scheduled ${new Date(d.scheduledFor).toLocaleString()}`:""}</span>
        <textarea className="input mt-2" rows={4} value={d.caption}
          onChange={e=>setDrafts(prev=>prev.map(x=>x.id===d.id?{...x,caption:e.target.value}:x))}/>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn-ghost btn-sm" onClick={()=>copy(d.caption)}>Copy caption</button>
          <button className="btn-ghost btn-sm" onClick={()=>{const a=document.createElement("a");
            a.href=URL.createObjectURL(new Blob([d.caption],{type:"text/plain"}));
            a.download=`${d.id}.txt`;a.click();}}>Download caption</button>
          {(["approved","scheduled","published","cancelled"] as const).map(st=>(
            <button key={st} className="btn-ghost btn-sm" disabled={draftStale(d,data.products)&&st!=="cancelled"}
              onClick={()=>setDrafts(prev=>prev.map(x=>x.id===d.id?{...x,status:st}:x))}>{st}</button>))}
          <input type="datetime-local" className="input !w-56" aria-label="Schedule"
            value={d.scheduledFor?new Date(new Date(d.scheduledFor).getTime()-new Date(d.scheduledFor).getTimezoneOffset()*60000).toISOString().slice(0,16):""}
            onChange={e=>setDrafts(prev=>prev.map(x=>x.id===d.id?{...x,scheduledFor:e.target.value,status:"scheduled"}:x))}/>
        </div></div>))}
      <p className="text-sm"><b>Reel templates:</b> {REEL_TEMPLATES.join(" · ")}</p>
      <details><summary className="cursor-pointer font-semibold">30-day content calendar</summary>
        {contentCalendar30(data.products).map(d=>(<p key={d.day} className="text-sm">
          {d.date} {d.weekday} — {d.theme} · {d.product} · {d.format} · {d.language} · {d.time}</p>))}
      </details>
      {(()=>{const r=weeklyReport(data.sales,data.expenses,data.ads,data.products,data.inquiries.length);
        return <p className="text-sm"><b>Weekly report (7d):</b> sales {r.sales} · revenue {money(r.revenue)} ·
          confirmed profit {money(r.confirmedProfit)} · opex {money(r.opex)} · marketing {money(r.marketing)} ·
          net confirmed {money(r.netConfirmed)} · inquiries {r.inquiries} ·
          unknown-cost inventory {r.unknownCostInventory}. {r.note}</p>;})()}
    </Section>

    <Section t="Marketplace performance diagnostics">
      {diagnoses.length===0&&<p className="muted">No tracked listings yet — add tracking in Phase 3 Tools.</p>}
      {diagnoses.map(d=>(<div key={d.listing.id} className="text-sm">
        <b>{d.product?.title??d.listing.channel}</b> · {d.listing.channel} · {d.listing.views??0} views ·
        {d.listing.inquiries??0} inquiries · {d.ageDays??"—"}d
        <span className="chip chip-warning ml-2">{d.issue}</span>
        <span className="muted block">{d.recommendation}</span></div>))}
      <p className="text-sm"><b>Promotion comparison</b> (lowest cost/inquiry first): {promoComparison(data.ads)
        .map(x=>`${x.platform}: ${x.costPerInquiry==null?"—":money(x.costPerInquiry)}/inquiry, ROI ${pct(x.roi)}`).join(" · ")||"no spend recorded"}</p>
    </Section>
  </div>);
}
