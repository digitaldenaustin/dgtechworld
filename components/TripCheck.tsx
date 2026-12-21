"use client";
import { useState } from "react";
import { tripEstimate } from "@/lib/trip";

export function TripCheck(){
  const [fields,setFields]=useState(["","","","0.35","0","","150"]);
  const [sale,ask,miles,rate,extras,hours,target]=fields.map(v=>v===""?NaN:Number(v));
  const result=tripEstimate(sale,ask,miles,rate,extras,hours,target);
  const usd=(v:number)=>v.toLocaleString("en-US",{style:"currency",currency:"USD"});
  return <details className="card p-5">
    <summary className="cursor-pointer font-bold">Is this pickup worth the drive?</summary>
    <p className="muted my-3 text-sm">Estimate the whole round trip. Use your own vehicle cost and a realistic quick sale, excluding sales tax. Defaults are examples.</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {["Quick resale $","Seller asks $","Round-trip miles","Cost per mile $","Repairs, tolls & fees $","Total hours","Target profit $"].map((label,i)=>
        <label key={label} className="text-sm">{label}
          <input type="number" step="any" inputMode="decimal" className="input" min={0} value={fields[i]}
            onChange={e=>setFields(fields.map((v,j)=>i===j?e.target.value:v))}/></label>)}
    </div>
    <p className="mt-4" role="status">{result?
      <>Vehicle {usd(result.travel)} · Estimated margin {usd(result.margin)} · {usd(result.hourly)}/hour
        <strong className="block">{result.ceiling<0?"Target unreachable even at zero cost":
          "Maximum purchase "+usd(result.ceiling)+(ask>result.ceiling?" · Above budget":" · Meets target")}</strong></>:
      "Enter all values, including positive hours and resale price."}</p>
  </details>;
}
