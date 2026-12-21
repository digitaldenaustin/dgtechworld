import type {ledger} from "@/lib/operations";
import {money} from "@/lib/calc";
export function OperatingGoals({month,report}:{month:string;report:ReturnType<ReturnType<typeof ledger>["period"]>}){
  return <section className="card grid gap-4 p-5">
    <h2 className="text-lg font-bold">Monthly operating profit · {month}</h2>
    <div><strong className="text-2xl">{money(report.net)}</strong>
      <p className="muted text-sm">{report.count} costed sales · {money(report.overhead)} in expenses and ads deducted · before income tax</p>
      {report.excluded>0&&<p role="status" className="mt-2 font-semibold">Partial result. Check costs for {report.excluded} excluded sale(s) before relying on this total.</p>}
    </div>
    <div className="grid gap-4 sm:grid-cols-2">{[4000,6000].map(goal=>{
      const gap=Math.max(0,goal-report.net);
      return <div key={goal}>
        <div className="flex justify-between"><b>{money(goal)} goal</b><span>{money(gap)} left</span></div>
        <progress aria-label={money(goal)+" monthly goal"} className="my-2 w-full accent-blue-600" max={goal} value={Math.max(0,Math.min(goal,report.net))}/>
        <p className="muted text-sm">{gap?Math.ceil(Math.round(gap*100)/15000)+" more sales at $150 each before further overhead":report.excluded?"Pending cost review":"Goal reached"}</p>
      </div>;
    })}</div>
  </section>;
}
