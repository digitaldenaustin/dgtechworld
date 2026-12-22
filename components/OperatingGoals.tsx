"use client";
import {useState} from "react";
import {turnoverPlan} from "@/lib/trip";
import {austinDate} from "@/lib/operations";
import type {ledger} from "@/lib/operations";
import {money} from "@/lib/calc";
export function OperatingGoals({month,report}:{month:string;report:ReturnType<ReturnType<typeof ledger>["period"]>}){
  const [inputs,change]=useState(["150","500","3000"]);
  const [year,m,d]=austinDate().split("-").map(Number);
  const days=new Date(Date.UTC(year,m,0)).getUTCDate()-d+1;
  return <section className="card grid gap-4 p-5">
    <h2 className="text-lg font-bold">Monthly operating profit · {month}</h2>
    <div><strong className="text-2xl">{money(report.net)}</strong>
      <p className="muted text-sm">{report.count} costed sales · {money(report.overhead)} in expenses and ads deducted · before income tax</p>
      {report.excluded>0&&<p role="status" className="mt-2 font-semibold">Partial result. Check costs for {report.excluded} excluded sale(s) before relying on this total.</p>}
    </div>
    <fieldset className="grid gap-3 sm:grid-cols-3">
      <legend className="mb-2 font-semibold">What would it take? · {days} days left including today</legend>
      {["Profit per sale after costs ($)","Average purchase ($)","Available capital ($)"].map((label,i)=>
        <label key={i} className="grid gap-1 text-sm">{label}
          <input className="input" type="number" inputMode="decimal" min="0" step="0.01" value={inputs[i]}
            onChange={e=>change(inputs.map((v,j)=>i===j?e.target.value:v))}/></label>)}
    </fieldset>
    <div className="grid gap-4 sm:grid-cols-2">{[4000,6000].map(goal=>{
      const gap=Math.max(0,goal-report.net);
      const plan=turnoverPlan(gap,+inputs[0],+inputs[1],+inputs[2],days);
      return <div key={goal}>
        <div className="flex justify-between"><b>{money(goal)} goal</b><span>{money(gap)} left</span></div>
        <progress aria-label={money(goal)+" monthly goal"} className="my-2 w-full accent-blue-600" max={goal} value={Math.max(0,Math.min(goal,report.net))}/>
        <p className="muted text-sm">{!gap?(report.excluded?"Pending cost review":"Goal reached"):
          !plan||inputs.some(v=>!v)?"Enter profit, cost and capital.":!plan.slots?"Capital below one purchase.":
          plan.sales+" sales · up to "+plan.slots+" items at once · "+plan.batches+" batches · "+plan.daysPerBatch+" days per batch"}</p>
      </div>;
    })}</div>
    <p className="muted text-xs">Planning estimates only. Assumes each batch sells in full, capital is reused immediately and there is no additional overhead.</p>
  </section>;
}
