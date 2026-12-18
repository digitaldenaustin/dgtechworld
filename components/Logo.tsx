/** Digital Den Austin mark: a den roofline sheltering a bold D, with a
 *  signal dot. Inline SVG so it stays crisp and pushable as text. */
export function Logo({ size = 40 }:{size?:number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img"
      aria-label="Digital Den Austin logo" className="shrink-0">
      <defs><linearGradient id="dda-logo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2563eb"/><stop offset="1" stopColor="#172554"/>
      </linearGradient></defs>
      <rect width="64" height="64" rx="15" fill="url(#dda-logo)"/>
      <path d="M10 27 L32 12 L54 27" fill="none" stroke="#93c5fd" strokeWidth="4.5"
        strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M23 47 V30 h8.5 a8.5 8.5 0 0 1 0 17 Z" fill="#ffffff"/>
      <path d="M27.5 34.5 v8 h4 a4 4 0 0 0 0-8 Z" fill="#1d4ed8"/>
      <circle cx="47" cy="45" r="3.4" fill="#38bdf8"/>
    </svg>);
}
