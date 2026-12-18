"use client";
import { useState } from "react";
import { useAdminData, uid, syncSaleRecord, syncPurchase } from "@/lib/store";
import { downloadCsv } from "@/lib/csv";
import { money, saleNetProfit } from "@/lib/calc";
export default function SalesPage(){
  const {data,update,ready}=useAdminData();
  const [f,setF]=useState({productTitle:"",salePrice:"",costBasis:"",platform:"local",fees:"",shippingCost:"",tax:"",packagingCost:"",otherExpenses:""});
  const [pur,setPur]=useState({productTitle:"",cost:"",source:"",supplier:""});
  if(!ready)return <p className="font-bold">Loading…</p>;
  const profit=data.sales.reduce((s,x)=>s+saleNetProfit(x),0);
  return (<div className="grid gap-6">
    <div><h1 className="text-3xl font-black">Sales & Purchases</h1>
    <p className="font-bold text-slate-500">Recorded net profit: {money(profit)} · {data.sales.length} sales · {data.purchases.length} purchases</p></div>
    <form id="record-sale" className="card grid gap-3 p-5 scroll-mt-24 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3"
      onSubmit={async e=>{e.preventDefault();
        const sale={id:uid(),productTitle:f.productTitle||"Manual sale",
          saleDate:new Date().toISOString().slice(0,10),platform:f.platform,
          salePrice:Number(f.salePrice),costBasis:Number(f.costBasis||0),
          fees:Number(f.fees||0),shippingCost:Number(f.shippingCost||0),
          tax:Number(f.tax||0),packagingCost:Number(f.packagingCost||0),otherExpenses:Number(f.otherExpenses||0)};
        update({...data,sales:[sale,...data.sales]});
        const res=await syncSaleRecord(sale);
        if(res.id)update({...data,sales:[{...sale,id:res.id},...data.sales]});
        if(res.error)alert(`Saved locally; Supabase sync failed: ${res.error}`);
        setF({productTitle:"",salePrice:"",costBasis:"",platform:"local",fees:"",shippingCost:"",tax:"",packagingCost:"",otherExpenses:""});}}>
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
      <input type="number" min="0" step="0.01" inputMode="decimal" className="input" placeholder="Tax $ (seller-borne)" value={f.tax}
        onChange={e=>setF({...f,tax:e.target.value})}/>
      <input type="number" min="0" step="0.01" inputMode="decimal" className="input" placeholder="Packaging $" value={f.packagingCost}
        onChange={e=>setF({...f,packagingCost:e.target.value})}/>
      <input type="number" min="0" step="0.01" inputMode="decimal" className="input" placeholder="Other expenses $" value={f.otherExpenses}
        onChange={e=>setF({...f,otherExpenses:e.target.value})}/>
      <button className="btn justify-center sm:col-span-3">Record sale (net = sale − cost − fees − shipping − tax − packaging − other)</button>
    </form>
    <div className="card overflow-x-auto dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full min-w-[640px] text-left text-sm"><thead>
        <tr className="border-b dark:border-slate-800">{["Date","Product","Platform","Price","Cost","Fees+Ship","Net profit"].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead>
      <tbody>{data.sales.map(s=>(<tr key={s.id} className="border-b dark:border-slate-800">
        <td className="p-3">{s.saleDate}</td><td className="p-3"><b>{s.productTitle}</b>{s.isTestData?" (test)":""}</td>
        <td className="p-3">{s.platform}</td><td className="p-3">{money(s.salePrice)}</td>
        <td className="p-3">{money(s.costBasis)}</td>
        <td className="p-3">{money(s.fees+s.shippingCost+(s.tax??0)+s.packagingCost+s.otherExpenses)}</td>
        <td className="p-3 font-black">{money(saleNetProfit(s))}</td></tr>))}
        {data.sales.length===0&&<tr><td className="p-3 text-slate-500" colSpan={7}>No sales recorded yet. Use “Mark sold” in Inventory for the full workflow.</td></tr>}
      </tbody></table></div>
    <form id="add-purchase" className="card grid gap-3 p-5 scroll-mt-24 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2"
      onSubmit={async e=>{e.preventDefault();
        const purchase={id:uid(),productTitle:pur.productTitle||"Purchase",
          date:new Date().toISOString().slice(0,10),cost:Number(pur.cost||0),
          source:pur.source||undefined,supplier:pur.supplier||undefined};
        update({...data,purchases:[purchase,...data.purchases]});
        const res=await syncPurchase(purchase);
        if(res.id)update({...data,purchases:[{...purchase,id:res.id},...data.purchases]});
        if(res.error)alert(`Saved locally; Supabase sync failed: ${res.error}`);
        setPur({productTitle:"",cost:"",source:"",supplier:""});}}>
      <h2 className="text-xl font-black sm:col-span-2">Add purchase</h2>
      <input required className="input" placeholder="Product purchased" value={pur.productTitle}
        onChange={e=>setPur({...pur,productTitle:e.target.value})}/>
      <input required type="number" min="0" step="0.01" inputMode="decimal" className="input" placeholder="Purchase cost $" value={pur.cost}
        onChange={e=>setPur({...pur,cost:e.target.value})}/>
      <input className="input" placeholder="Source (Facebook, walk-in…)" value={pur.source}
        onChange={e=>setPur({...pur,source:e.target.value})}/>
      <input className="input" placeholder="Supplier / seller" value={pur.supplier}
        onChange={e=>setPur({...pur,supplier:e.target.value})}/>
      <button className="btn justify-center sm:col-span-2">Add purchase</button>
    </form>
    <div className="card p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-black">Purchases</h2>
      <button className="btn-ghost" onClick={()=>downloadCsv("sales.csv",data.sales.map(s=>({
        date:s.saleDate,product:s.productTitle,platform:s.platform,sale_price:s.salePrice,
        cost_basis:s.costBasis,fees:s.fees,shipping:s.shippingCost,tax:s.tax??0,
        packaging:s.packagingCost,other:s.otherExpenses,net_profit:saleNetProfit(s)})))}>Export sales CSV</button></div>
      {data.purchases.length===0?<p className="mt-2 text-slate-500">No purchases recorded. Adding inventory with a cost creates one automatically.</p>
      :<ul className="mt-3 grid gap-2 text-sm">{data.purchases.map(p=>(
        <li key={p.id} className="flex justify-between"><span>{p.date} — <b>{p.productTitle}</b>{p.isTestData?" (test)":""} {p.source?`· ${p.source}`:""}</span>
        <b>{money(p.cost)}</b></li>))}</ul>}
    </div>
  </div>);
}
