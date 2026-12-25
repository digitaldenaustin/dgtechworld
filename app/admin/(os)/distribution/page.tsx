"use client";
import { useEffect, useMemo, useState } from "react";
import { useAdminData } from "@/lib/store";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { CROSSPOST_CHANNELS, queueForProduct, mergeQueue, approveAll, retryTask,
  taskToRow, rowToTask, type CrosspostTask } from "@/lib/crosspost";
const KEY="digital-den-crosspost-v1";
const label=(id:string)=>CROSSPOST_CHANNELS.find(c=>c.id===id)?.label??id;
export default function DistributionPage(){
  const {data,ready}=useAdminData();
  const [tasks,setTasks]=useState<CrosspostTask[]>([]);
  const [msg,setMsg]=useState("Loading queue…");
  const [urls,setUrls]=useState<Record<string,string>>({});
  const [lang,setLang]=useState<"en"|"es">("en");
  useEffect(()=>{ (async()=>{
    let local:CrosspostTask[]=[]; try{local=JSON.parse(localStorage.getItem(KEY)??"[]");}catch{}
    const sb=supabaseConfigured()?createClient():null;
    if(sb){ const {data:rows,error}=await sb.from("distribution_tasks" as never)
        .select("*").order("created_at",{ascending:false});
      if(!error&&rows){ setTasks(mergeQueue((rows as Record<string,unknown>[]).map(rowToTask),local));
        setMsg("Queue saved in Supabase (distribution_tasks) + this browser."); return; }
      setMsg(`Supabase queue unavailable (${error?.message}); using this browser. Apply the cross-posting migration on dev first.`);
    } else setMsg("Supabase not configured — queue saved in this browser only.");
    setTasks(local);
  })(); },[]);
  const persist=async(next:CrosspostTask[])=>{
    setTasks(next); try{localStorage.setItem(KEY,JSON.stringify(next));}catch{}
    const sb=supabaseConfigured()?createClient():null;
    if(sb&&next.length){ const {error}=await sb.from("distribution_tasks" as never)
      .upsert(next.map(taskToRow) as never);
      if(error) setMsg(`Saved in browser; Supabase: ${error.message}`); }
  };
  const published=useMemo(()=>data.products.filter(p=>p.isPublished&&p.status!=="sold"&&!p.isTestData),[data.products]);
  const byProduct=useMemo(()=>{ const m=new Map<string,CrosspostTask[]>();
    tasks.forEach(t=>m.set(t.productId,[...(m.get(t.productId)??[]),t])); return m; },[tasks]);
  if(!ready) return <p className="muted">Loading…</p>;
  const generate=(pid:string)=>{ const p=data.products.find(x=>x.id===pid); if(!p)return;
    persist(mergeQueue(tasks,queueForProduct(p))); setMsg(`Queue ready for ${p.title} — tap Approve All.`); };
  const setStatus=(t:CrosspostTask,status:CrosspostTask["status"],extra:Partial<CrosspostTask>={})=>
    persist(tasks.map(x=>x.id===t.id?{...x,status,...extra}:x));
  const copy=async(t:string)=>{ try{await navigator.clipboard.writeText(t);setMsg("Caption copied.");}catch{setMsg("Copy failed.");} };
  return <div className="grid gap-5">
    <div><h1 className="text-2xl font-bold tracking-tight">Cross-posting queue</h1>
    <p className="muted mt-1">List once on the website → approve once → post to Marketplace, OfferUp, Nextdoor, groups, FB/IG post + Reel and TikTok. Price/sold changes create sync tasks. Craigslist excluded for now. Nothing posts or spends automatically.</p>
    <p className="muted mt-1 text-sm">{msg}</p></div>
    <div className="flex gap-2">
      <button className={`btn btn-sm ${lang==="en"?"":"btn-ghost"}`} onClick={()=>setLang("en")}>English captions</button>
      <button className={`btn btn-sm ${lang==="es"?"":"btn-ghost"}`} onClick={()=>setLang("es")}>Spanish captions</button>
    </div>
    {published.length===0&&<section className="card p-4 sm:p-5">No published products yet. Publish an item in Inventory, then generate its queue here.</section>}
    {published.map(p=>{ const list=byProduct.get(p.id)??[];
      const pending=list.filter(t=>t.status==="pending_approval").length; const blocked=!p.price||!(p.images?.length); const blockedReason=!p.price&&!(p.images?.length)?"Add a price and at least one photo before queueing.":!p.price?"Add a price before queueing.":"Add at least one photo before queueing.";
      return <section key={p.id} className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold">{p.title} — ${p.price}</h2>
          <p className="muted text-sm">{p.images?.length??0} exact-item photos · {list.length} tasks · {pending} awaiting approval</p></div>
          <div className="flex w-full gap-2 sm:w-auto">
            <button className="btn btn-ghost min-h-11 flex-1 sm:flex-none" disabled={blocked} title={blocked?blockedReason:undefined} onClick={()=>generate(p.id)}>Generate queue</button>{blocked&&<p className="w-full text-sm text-red-600">{blockedReason}</p>}
            <button className="btn min-h-11 flex-1 sm:flex-none" disabled={!pending}
              onClick={()=>{persist(approveAll(tasks,p.id));setMsg(`Approved all for ${p.title}. Ready to post each channel.`);}}>Approve All</button>
          </div>
        </div>
        <div className="mt-4 grid gap-3">
        {list.map(t=><div key={t.id} className="rounded-xl border border-[var(--line)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b>{label(t.channel)}</b>
            <span className="chip">{t.action.replace("_"," ")} · {t.status.replaceAll("_"," ")}{t.attempts?` · tries ${t.attempts}`:""}</span>
          </div>
          <pre className="muted mt-2 whitespace-pre-wrap text-sm">{lang==="en"?t.captionEn:t.captionEs}</pre>
          {t.lastError&&<p className="mt-1 text-sm text-red-600">{t.lastError}</p>}
          {t.externalUrl&&<a className="mt-1 block text-sm underline" href={t.externalUrl} target="_blank" rel="noreferrer">{t.externalUrl}</a>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn btn-ghost min-h-11" onClick={()=>copy(lang==="en"?t.captionEn:t.captionEs)}>Copy caption</button>
            {t.status==="pending_approval"&&<button className="btn btn-sm" onClick={()=>setStatus(t,"approved")}>Approve</button>}
            {t.status==="failed"&&<button className="btn btn-sm" onClick={()=>persist(retryTask(tasks,t.id))}>Retry</button>}
            {t.status!=="posted"&&<button className="btn btn-ghost btn-sm" onClick={()=>setStatus(t,"skipped")}>Skip</button>}
          </div>
          {t.status!=="posted"&&<div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input className="input min-h-11 flex-1" inputMode="url" placeholder="Paste posted link after posting" value={urls[t.id]??""}
              onChange={e=>setUrls({...urls,[t.id]:e.target.value})} />
            <button className="btn btn-sm" onClick={()=>setStatus(t,"posted",{externalUrl:urls[t.id]||undefined})}>Mark posted</button>
            <button className="btn btn-ghost btn-sm" onClick={()=>setStatus(t,"failed",{lastError:"Posting failed — retry when ready."})}>Mark failed</button>
          </div>}
        </div>)}
        </div>
      </section>; })}
  </div>;
}
