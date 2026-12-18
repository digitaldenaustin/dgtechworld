export function BarChart({ title, data }:{title:string;data:{label:string;value:number}[]}) {
  const max = Math.max(1, ...data.map(d => Math.abs(d.value)));
  return (<div className="card p-5">
    <h3 className="font-semibold tracking-tight">{title}</h3>
    {data.length === 0
      ? <p className="faint mt-3 text-sm">Nothing recorded yet.</p>
      : (<svg viewBox={`0 0 320 ${Math.max(60, data.length * 34)}`} className="mt-3 w-full"
          role="img" aria-label={title}>
          {data.map((d, i) => { const w = Math.abs(d.value) / max * 160; return (
            <g key={d.label}>
              <text x="0" y={i * 34 + 16} fontSize="11" fill="var(--text-3)">{d.label.slice(0, 14)}</text>
              <rect x="92" y={i * 34 + 4} width={Math.max(w, 2)} height="16" rx="5"
                fill={d.value < 0 ? "var(--danger)" : "var(--brand)"} />
              <text x={98 + w} y={i * 34 + 16} fontSize="11" fontWeight="600" fill="var(--text)">
                ${Math.round(d.value).toLocaleString()}</text>
            </g>); })}
        </svg>)}
  </div>);
}
