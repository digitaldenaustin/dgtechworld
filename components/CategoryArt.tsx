/** Professional category illustrations (inline SVG scenes, clearly
 *  illustrative — never presented as photos of real inventory). */
const SCENES: Record<string,{from:string;to:string;accent:string}> = {
  Phones:{from:"#1e3a8a",to:"#2563eb",accent:"#93c5fd"},
  Gaming:{from:"#312e81",to:"#7c3aed",accent:"#c4b5fd"},
  Computers:{from:"#0f172a",to:"#334155",accent:"#7dd3fc"},
  Cameras:{from:"#111827",to:"#374151",accent:"#fbbf24"},
  Accessories:{from:"#164e63",to:"#0891b2",accent:"#a5f3fc"},
};
export function CategoryArt({ category, className }:{category:string;className?:string}) {
  const s = SCENES[category] ?? SCENES.Accessories;
  const id = `art-${category.toLowerCase()}`;
  return (
    <svg viewBox="0 0 320 200" className={className} role="img"
      aria-label={`${category} illustration`} preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={s.from}/><stop offset="1" stopColor={s.to}/>
      </linearGradient></defs>
      <rect width="320" height="200" fill={`url(#${id})`}/>
      <circle cx="272" cy="34" r="52" fill="#ffffff" opacity=".08"/>
      <circle cx="36" cy="176" r="64" fill="#ffffff" opacity=".07"/>
      {category==="Phones" && (<g>
        <rect x="128" y="26" width="64" height="132" rx="14" fill="#0b1220"/>
        <rect x="134" y="36" width="52" height="104" rx="8" fill={s.accent} opacity=".9"/>
        <rect x="152" y="30" width="16" height="4" rx="2" fill="#334155"/>
        <rect x="142" y="52" width="36" height="6" rx="3" fill="#ffffff" opacity=".85"/>
        <rect x="142" y="66" width="26" height="6" rx="3" fill="#ffffff" opacity=".55"/>
        <circle cx="160" cy="150" r="4" fill="#475569"/>
        <rect x="206" y="58" width="44" height="92" rx="11" fill="#ffffff" opacity=".22"/>
      </g>)}
      {category==="Gaming" && (<g>
        <path d="M92 82 h136 a34 34 0 0 1 30 50 l-6 12 a16 16 0 0 1-26 4 l-16-16 H110 l-16 16 a16 16 0 0 1-26-4 l-6-12 a34 34 0 0 1 30-50Z" fill="#0b1220"/>
        <path d="M112 100 v28 M98 114 h28" stroke={s.accent} strokeWidth="8" strokeLinecap="round"/>
        <circle cx="196" cy="102" r="7" fill="#f472b6"/><circle cx="216" cy="118" r="7" fill="#38bdf8"/>
        <circle cx="196" cy="130" r="7" fill="#a3e635"/><circle cx="176" cy="118" r="7" fill="#fbbf24"/>
      </g>)}
      {category==="Computers" && (<g>
        <rect x="86" y="44" width="148" height="96" rx="10" fill="#0b1220"/>
        <rect x="94" y="52" width="132" height="80" rx="6" fill={s.accent} opacity=".85"/>
        <rect x="106" y="66" width="64" height="8" rx="4" fill="#ffffff" opacity=".9"/>
        <rect x="106" y="84" width="92" height="8" rx="4" fill="#ffffff" opacity=".55"/>
        <rect x="106" y="102" width="48" height="8" rx="4" fill="#ffffff" opacity=".55"/>
        <path d="M70 152 h180 l10 14 H60Z" fill="#1e293b"/>
      </g>)}
      {category==="Cameras" && (<g>
        <rect x="78" y="66" width="164" height="92" rx="16" fill="#0b1220"/>
        <rect x="128" y="48" width="64" height="24" rx="8" fill="#0b1220"/>
        <circle cx="160" cy="112" r="36" fill="#1f2937"/>
        <circle cx="160" cy="112" r="26" fill={s.accent} opacity=".9"/>
        <circle cx="160" cy="112" r="13" fill="#0b1220"/>
        <circle cx="151" cy="103" r="5" fill="#ffffff" opacity=".9"/>
        <rect x="92" y="80" width="26" height="10" rx="5" fill={s.accent}/>
        <circle cx="222" cy="85" r="6" fill="#f87171"/>
      </g>)}
      {category==="Accessories" && (<g>
        <path d="M96 142 v-34 a64 64 0 0 1 128 0 v34" fill="none" stroke="#0b1220" strokeWidth="18" strokeLinecap="round"/>
        <rect x="76" y="126" width="40" height="56" rx="16" fill="#0b1220"/>
        <rect x="204" y="126" width="40" height="56" rx="16" fill="#0b1220"/>
        <rect x="86" y="138" width="20" height="32" rx="10" fill={s.accent}/>
        <rect x="214" y="138" width="20" height="32" rx="10" fill={s.accent}/>
      </g>)}
    </svg>);
}
