"use client";
import {austinDate} from "@/lib/operations";
import { useState } from "react";
import { useAdminData, uid, syncExpense, deleteRow } from "@/lib/store";
import { money } from "@/lib/calc";
export default function Page(){
  const {data,update,ready}=useAdminData();
  const [f,setF]=useState<Record<string,string>>({});
  if(!ready)return <p className="font-bold">Loading…</p>;
  const items=data.expenses;
  return (<div className="grid gap-5">
    <div><h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">Expenses</h1>
    <p className="font-bold text-[var(--text-3)]">{money(items.reduce((s,x)=>s+x.amount,0))} total recorded</p></div>
    <form id="add-expense" className="card grid gap-3 p-5 scroll-mt-24 sm:grid-cols-3"
      onSubmit={async e=>{e.preventDefault();
        const record={id:uid(),...Object.fromEntries(
          [["category","Category","text"],["vendor","Vendor","text"],["amount","Amount $","number"],["notes","Notes","text"]].map(([k,,type])=>[k,type==="number"?Number(f[k]||0):type==="checkbox"?f[k]==="on":(f[k]||undefined)])),
          date:austinDate()} as never;
        update({...data,expenses:[record,...items]});
        const res=await syncExpense(record as never);
        if(res.id)update({...data,expenses:[{...(record as object),id:res.id} as never,...items]});
        if(res.error)alert(`Saved on this device — sync didn't go through (${res.error}).`);
        setF({});}}>
      { [["category","Category","text"],["vendor","Vendor","text"],["amount","Amount $","number"],["notes","Notes","text"]].map(([k,label,type])=>(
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
        <span>{`${(x as {date:string}).date} — ${(x as {category:string}).category} ${(x as {vendor?:string}).vendor??''} · ${money((x as {amount:number}).amount)}`}</span>
        <button className="font-bold text-red-600" onClick={async ()=>{update({...data,expenses:items.filter((_,j)=>j!==i)});const err=await deleteRow("expenses",(x as {id:string}).id);if(err)alert(`Couldn't delete everywhere (${err}).`);}}>Delete</button>
      </div>))}
    </div>
  </div>);
}
