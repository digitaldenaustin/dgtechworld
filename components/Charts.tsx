export function BarChart({ title, data }:{title:string;data:{label:string;value:number}[]}) {
  const max = Math.max(1,...data.map(d=>Math.abs(d.value)));
  return (<div className="card p-5 dark:border-slate-800 dark:bg-slate-900">
    <h3 className="font-black">{title}</h3>
    {data.length===0 ? <p className="mt-3 text-sm text-slate-500">No data yet.</p> : (
    <svg viewBox={`0 0 320 ${Math.max(60,data.length*34)}`} className="mt-3 w-full" role="img" aria-label={title}>
      {data.map((d,i)=>{ const wdt=Math.abs(d.value)/max*170; return (
        <g key={d.label}>
          <text x="0" y={i*34+16} fontSize="11" fill="currentColor">{d.label.slice(0,14)}</text>
          <rect x="95" y={i*34+4} width={wdt} height="16" rx="4"
            fill={d.value<0?"#dc2626":"#2563eb"}/>
          <text x={100+wdt} y={i*34+16} fontSize="11" fill="currentColor">
            ${Math.round(d.value).toLocaleString()}</text>
        </g>);})}
    </svg>)}
  </div>);
}
