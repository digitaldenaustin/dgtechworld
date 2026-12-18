/** Digital Den Austin mark: circuit-node D monogram — a solid ink
 *  rounded square, white D whose bowl is drawn as circuit traces ending
 *  in amber nodes. Premium electronics marketplace, no gradient. */
export function Logo({ size = 40 }:{size?:number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img"
      aria-label="Digital Den Austin logo" className="shrink-0">
      <rect width="64" height="64" rx="14" fill="#101828"/>
      <path d="M20 14 v36" stroke="#ffffff" strokeWidth="6" strokeLinecap="round"/>
      <path d="M20 17 h9 a15 15 0 0 1 0 30 h-9" fill="none" stroke="#ffffff"
        strokeWidth="6" strokeLinecap="round"/>
      <path d="M29 32 h9 l5-6" fill="none" stroke="#f59e0b" strokeWidth="3.5"
        strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="45" cy="24" r="3.4" fill="#f59e0b"/>
      <circle cx="20" cy="14" r="3.4" fill="#f59e0b"/>
    </svg>);
}
