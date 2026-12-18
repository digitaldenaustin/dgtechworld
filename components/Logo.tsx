/** Digital Den Austin mark: a solid ink rounded square with a white
 *  "den arch" doorway whose negative space forms a D, plus an amber
 *  signal node. No gradient, no generic letter. */
export function Logo({ size = 40 }:{size?:number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img"
      aria-label="Digital Den Austin logo" className="shrink-0">
      <rect width="64" height="64" rx="14" fill="#101828"/>
      <path d="M18 50 V26 a14 14 0 0 1 28 0 V50 h-8 V27 a6 6 0 0 0 -12 0 V50 Z" fill="#ffffff"/>
      <circle cx="32" cy="41" r="3.6" fill="#f59e0b"/>
      <path d="M14 54 h36" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round"/>
    </svg>);
}
