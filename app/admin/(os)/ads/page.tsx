"use client";
import {austinDate} from "@/lib/operations";
import { useState } from "react";
import { useAdminData, uid, syncAdSpend, deleteRow } from "@/lib/store";
import { money } from "@/lib/calc";
export default function Page(){
  const {data,update,ready}=useAdminData();
  const [f,setF]=useState<Record<string,string>>({});
  if(!ready)return <p className="font-bold">Loading…</p>;
  const items=data.ads;
  return (<div className="grid gap-5">
    <div><h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">Advertising</h1>
    <p className="font-bold text-[var(--text-3)]">{money(items.reduce((s,x)=>s+x.amount,0))} total ad spend · no spend without owner approval</p></div>
    <form className="card grid gap-3 p-5 sm:grid-cols-3"
      onSubmit={async e=>{e.preventDefault();
        const record={id:uid(),...Object.fromEntries(
          [["platform","Platform","text"],["campaign","Campaign","text"],["amount","Spend $","number"],["messages","Messages","number"],["qualifiedInquiries","Qualified inquiries","number"],["salesAttributed","Sales attributed","number"],["revenueAttributed","Revenue attributed $","number"]].map(([k,,type])=>[k,type==="number"?Number(f[k]||0):type==="checkbox"?f[k]==="on":(f[k]||undefined)])),
          date:austinDate()} as never;
        update({...data,ads:[record,...items]});
        const res=await syncAdSpend(record as never);
        if(res.id)update({...data,ads:[{...(record as object),id:res.id} as never,...items]});
        if(res.error)alert(`Saved on this device — sync didn't go through (${res.error}).`);
        setF({});}}>
      { [["platform","Platform","text"],["campaign","Campaign","text"],["amount","Spend $","number"],["messages","Messages","number"],["qualifiedInquiries","Qualified inquiries","number"],["salesAttributed","Sales attributed","number"],["revenueAttributed","Revenue attributed $","number"]].map(([k,label,type])=>(
        <label key={k} className="grid gap-1"><span className="label">{label}</span>
        {type==="checkbox"
          ?<input type="checkbox" checked={f[k]==="on"}
              onChange={e=>setF({...f,[k]:e.target.checked?"on":""})}/>
          :<input type={type} className="input" value={f[k]||""}
              onChange={e=>setF({...f,[k]:e.target.value})}/>}</label>))}
      <button className="btn justify-center sm:col-span-3">Add</button>
    </form>
    <div className="card grid gap-2 p-5">
      {items.length===0?<p className="text-[var(--text-3)]">Nothing recorded yet.</p>
      :items.map((x:any,i:number)=>(<div key={i} className="flex flex-wrap justify-between gap-2 border-b border-[var(--line)] pb-2 text-sm">
        <span>{`${(x as {date:string}).date} — ${(x as {platform:string}).platform} · spend ${money((x as {amount:number}).amount)} · cost/sale ${(x as {salesAttributed?:number}).salesAttributed?money((x as {amount:number}).amount/(x as {salesAttributed:number}).salesAttributed):'—'} · ROAS ${(x as {revenueAttributed?:number}).revenueAttributed?(((x as {revenueAttributed:number}).revenueAttributed/(x as {amount:number}).amount).toFixed(2)+'x'):'—'}`}</span>
        <button className="font-bold text-red-600" onClick={async ()=>{update({...data,ads:items.filter((_,j)=>j!==i)});const err=await deleteRow("ad_spend",(x as {id:string}).id);if(err)alert(`Couldn't delete everywhere (${err}).`);}}>Delete</button>
      </div>))}
    </div>
  </div>);
}
