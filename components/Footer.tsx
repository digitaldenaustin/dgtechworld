import Link from "next/link";
import { MapPin, ClipboardCheck, Eye } from "lucide-react";
import { SERVICE_AREA_LIST } from "@/lib/brand";
export function Footer() {
  return (
    <footer className="page-pad-bottom mt-20 border-t border-[var(--line)] bg-[var(--surface)] md:pb-10">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] text-[15px] font-bold text-white"
              style={{ background: "linear-gradient(145deg,#2563eb,#1e40af)" }}>D</span>
            <span className="text-lg font-bold tracking-tight">Digital Den Austin</span>
          </div>
          <p className="muted mt-3 max-w-sm text-[15px]">
            Buy smarter. Sell easier. Quality electronics. Competitive prices.
            Local transactions.</p>
          <div className="mt-5 grid gap-2 text-[14px] font-medium text-[var(--text-2)]">
            <span className="flex items-center gap-2"><MapPin size={16} className="text-[var(--brand)]" />Serving Austin and surrounding communities within 60 miles</span>
            <span className="flex items-center gap-2"><ClipboardCheck size={16} className="text-[var(--brand)]" />Every device tested before listing</span>
            <span className="flex items-center gap-2"><Eye size={16} className="text-[var(--brand)]" />Inspect and test before you pay</span>
          </div>
        </div>
        <nav className="grid content-start gap-2.5 text-[15px] font-medium" aria-label="Footer">
          <span className="label mb-1">Shop</span>
          <Link href="/inventory" className="hover:text-[var(--brand)]">Buy Tech</Link>
          <Link href="/sell" className="hover:text-[var(--brand)]">Sell Your Tech</Link>
          <Link href="/inventory?category=Phones" className="hover:text-[var(--brand)]">Phones</Link>
          <Link href="/inventory?category=Gaming" className="hover:text-[var(--brand)]">Gaming</Link>
        </nav>
        <div className="grid content-start gap-2.5 text-[15px]">
          <span className="label mb-1">Contact</span>
          <a href="mailto:digitaldenaustin@gmail.com" className="font-medium hover:text-[var(--brand)]">
            digitaldenaustin@gmail.com</a>
          <span className="muted">Cash only · Firm prices · No trades or holds · First come, first served</span>
          <span className="muted">Austin-area pickup — exact location shared once a pickup is arranged.</span>
          <span className="faint mt-4 text-sm">© 2026 Digital Den Austin · dgtechworld.com</span>
        </div>
      </div>
      <div className="container border-t border-[var(--line)] py-6">
        <p className="faint text-sm leading-6">
          <span className="font-semibold text-[var(--text-2)]">Service area:</span>{" "}
          {SERVICE_AREA_LIST} and surrounding areas, within a 60-mile radius of Austin.</p>
      </div>
    </footer>);
}
