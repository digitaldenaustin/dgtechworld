"use client";
import {austinDate} from "@/lib/operations";
import { useState } from "react";
import { useAdminData, uid, syncCustomer, deleteRow } from "@/lib/store";
import { money } from "@/lib/calc";
export default function Page(){
  const {data,update,ready}=useAdminData();
  const [f,setF]=useState<Record<string,string>>({});
  if(!ready)return <p className="font-bold">Loading…</p>;
  const items=data.customers;
  return (<div className="grid gap-5">
    <div><h1 className="text-[28px] font-bold tracking-tight md:text-[32px]">Customers</h1>
    <p className="font-bold text-[var(--text-3)]">{items.length} customers · consent required before any outreach</p></div>
    <form className="card grid gap-3 p-5 sm:grid-cols-3"
      onSubmit={async e=>{e.preventDefault();
        const record={id:uid(),...Object.fromEntries(
          [["name","Name","text"],["contactValue","Email / phone","text"],["interests","Interests","text"],["status","Status","text"],["consent","Consent to updates","checkbox"],["notes","Notes","text"]].map(([k,,type])=>[k,type==="number"?Number(f[k]||0):type==="checkbox"?f[k]==="on":(f[k]||undefined)])),
          date:austinDate()} as never;
        update({...data,customers:[record,...items]});
        const res=await syncCustomer(record as never);
        if(res.id)update({...data,customers:[{...(record as object),id:res.id} as never,...items]});
        if(res.error)alert(`Saved on this device — sync didn't go through (${res.error}).`);
        setF({});}}>
      { [["name","Name","text"],["contactValue","Email / phone","text"],["interests","Interests","text"],["status","Status","text"],["consent","Consent to updates","checkbox"],["notes","Notes","text"]].map(([k,label,type])=>(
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
        <span>{`${(x as {name:string}).name} · ${(x as {contactValue?:string}).contactValue??''} · ${(x as {interests?:string}).interests??''} · consent: ${(x as {consent:boolean}).consent?'yes':'no'}`}</span>
        <button className="font-bold text-red-600" onClick={async ()=>{update({...data,customers:items.filter((_,j)=>j!==i)});const err=await deleteRow("customers",(x as {id:string}).id);if(err)alert(`Couldn't delete everywhere (${err}).`);}}>Delete</button>
      </div>))}
    </div>
  </div>);
}
