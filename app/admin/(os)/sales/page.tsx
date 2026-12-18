"use client";
import { useState } from "react";
import { useAdminData, uid, syncSaleRecord } from "@/lib/store";
import { money, saleNetProfit } from "@/lib/calc";
export default function SalesPage(){
  const {data,update,ready}=useAdminData();
  const [f,setF]=useState({productTitle:"",salePrice:"",costBasis:"",platform:"local",fees:"",shippingCost:""});
  if(!ready)return <p className="font-bold">Loading…</p>;
  const profit=data.sales.reduce((s,x)=>s+saleNetProfit(x),0);
  return (<div className="grid gap-6">
    <div><h1 className="text-3xl font-black">Sales & Purchases</h1>
    <p className="font-bold text-slate-500">Recorded net profit: {money(profit)} · {data.sales.length} sales · {data.purchases.length} purchases</p></div>
    <form className="card grid gap-3 p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3"
      onSubmit={async e=>{e.preventDefault();
        const sale={id:uid(),productTitle:f.productTitle||"Manual sale",
          saleDate:new Date().toISOString().slice(0,10),platform:f.platform,
          salePrice:Number(f.salePrice),costBasis:Number(f.costBasis||0),
          fees:Number(f.fees||0),shippingCost:Number(f.shippingCost||0),
          packagingCost:0,otherExpenses:0};
        update({...data,sales:[sale,...data.sales]});
        const res=await syncSaleRecord(sale);
        if(res.id)update({...data,sales:[{...sale,id:res.id},...data.sales]});
        if(res.error)alert(`Saved locally; Supabase sync failed: ${res.error}`);
        setF({productTitle:"",salePrice:"",costBasis:"",platform:"local",fees:"",shippingCost:""});}}>
      <h2 className="text-xl font-black sm:col-span-3">Record sale manually</h2>
      <input required className="input" placeholder="Product" value={f.productTitle}
        onChange={e=>setF({...f,productTitle:e.target.value})}/>
      <input required type="number" min="0" className="input" placeholder="Sale price $"
        value={f.salePrice} onChange={e=>setF({...f,salePrice:e.target.value})}/>
      <input type="number" min="0" className="input" placeholder="Cost basis $"
        value={f.costBasis} onChange={e=>setF({...f,costBasis:e.target.value})}/>
      <select className="input" value={f.platform} onChange={e=>setF({...f,platform:e.target.value})}>
        {["local","Facebook Marketplace","OfferUp","eBay","Craigslist","Website"].map(p=><option key={p}>{p}</option>)}</select>
      <input type="number" min="0" className="input" placeholder="Fees $"
        value={f.fees} onChange={e=>setF({...f,fees:e.target.value})}/>
      <input type="number" min="0" className="input" placeholder="Shipping $"
        value={f.shippingCost} onChange={e=>setF({...f,shippingCost:e.target.value})}/>
      <button className="btn justify-center sm:col-span-3">Record sale (net profit auto-calculated)</button>
    </form>
    <div className="card overflow-x-auto dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full min-w-[640px] text-left text-sm"><thead>
        <tr className="border-b dark:border-slate-800">{["Date","Product","Platform","Price","Cost","Fees+Ship","Net profit"].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead>
      <tbody>{data.sales.map(s=>(<tr key={s.id} className="border-b dark:border-slate-800">
        <td className="p-3">{s.saleDate}</td><td className="p-3"><b>{s.productTitle}</b>{s.isTestData?" (test)":""}</td>
        <td className="p-3">{s.platform}</td><td className="p-3">{money(s.salePrice)}</td>
        <td className="p-3">{money(s.costBasis)}</td>
        <td className="p-3">{money(s.fees+s.shippingCost+s.packagingCost+s.otherExpenses)}</td>
        <td className="p-3 font-black">{money(saleNetProfit(s))}</td></tr>))}
        {data.sales.length===0&&<tr><td className="p-3 text-slate-500" colSpan={7}>No sales recorded yet. Use “Mark sold” in Inventory for the full workflow.</td></tr>}
      </tbody></table></div>
    <div className="card p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-xl font-black">Purchases</h2>
      {data.purchases.length===0?<p className="mt-2 text-slate-500">No purchases recorded. Adding inventory with a cost creates one automatically.</p>
      :<ul className="mt-3 grid gap-2 text-sm">{data.purchases.map(p=>(
        <li key={p.id} className="flex justify-between"><span>{p.date} — <b>{p.productTitle}</b>{p.isTestData?" (test)":""} {p.source?`· ${p.source}`:""}</span>
        <b>{money(p.cost)}</b></li>))}</ul>}
    </div>
  </div>);
}
