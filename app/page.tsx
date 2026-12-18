import Link from "next/link";
import type { Metadata } from "next";
import { Smartphone, Gamepad2, Laptop, Camera, Headphones, MapPin,
  ClipboardCheck, Eye, ArrowRight, PackageSearch } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { getPublicProducts } from "@/lib/products";
import { StorefrontShell } from "@/components/StorefrontShell";
import { HERO_HEADLINE, HERO_TAGLINE, PICKUP_NOTE, SERVICE_AREA_LIST, SERVICE_PHRASE_WITH_RADIUS } from "@/lib/brand";
export const metadata: Metadata = {
  title: `Digital Den Austin | ${HERO_HEADLINE}`,
  description: `${HERO_TAGLINE} Tested used iPhones, gaming consoles, MacBooks and cameras for buyers and sellers in Austin, Round Rock, Cedar Park, Georgetown and nearby communities — inspect and test before paying.`,
  alternates: { canonical: "/" } };
export const dynamic = "force-dynamic";

const SHORTCUTS = [
  { label: "Phones", href: "/inventory?category=Phones", Icon: Smartphone },
  { label: "Gaming", href: "/inventory?category=Gaming", Icon: Gamepad2 },
  { label: "Computers", href: "/inventory?category=Computers", Icon: Laptop },
  { label: "Cameras", href: "/inventory?category=Cameras", Icon: Camera },
  { label: "Accessories", href: "/inventory?category=Accessories", Icon: Headphones },
];
const PROMISES = [
  { Icon: MapPin, title: "Local pickup", body: `${SERVICE_PHRASE_WITH_RADIUS} ${PICKUP_NOTE}` },
  { Icon: ClipboardCheck, title: "Tested before listing", body: "Devices are function-tested before they go up for sale, and listings use photos of the exact item." },
  { Icon: Eye, title: "Transparent condition", body: "Cosmetic notes and defects are stated up front. Inspect and test the item yourself before paying." },
];
async function HomeContent() {
  const { products } = await getPublicProducts();
  return (<>
    <section className="border-b border-[var(--line)] border-[var(--line)] bg-[var(--surface)]">
      <div className="container py-14 md:py-20">
        <p className="eyebrow">Digital Den Austin</p>
        <h1 className="mt-4 max-w-3xl text-[42px] font-bold leading-[1.04] tracking-[-.03em] md:text-[64px]">
          Buy smarter. <span className="text-[var(--brand)]">Sell easier.</span></h1>
        <p className="mt-5 text-xl font-semibold tracking-tight md:text-2xl">
          Quality electronics. Competitive prices. Local transactions.</p>
        <p className="muted mt-3 max-w-2xl text-lg leading-8">
          Tested pre-owned iPhones, PS5 and Xbox consoles, MacBooks, cameras and more —
          real photos of the exact item, honest condition notes, and inspection before you pay.</p>
        <p className="mt-3 flex items-center gap-2 font-medium text-[var(--text-2)]">
          <MapPin size={18} className="shrink-0 text-[var(--brand)]" />
          Serving Austin and surrounding communities within 60 miles.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/inventory" className="btn" style={{ minHeight: 52, paddingInline: 26, fontSize: 16 }}>
            Buy Tech <ArrowRight size={18} /></Link>
          <Link href="/sell" className="btn-ghost" style={{ minHeight: 52, paddingInline: 26, fontSize: 16 }}>
            Sell Your Tech</Link>
        </div>
        <div className="no-scrollbar -mx-4 mt-12 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-5 md:px-0">
          {SHORTCUTS.map(({ label, href, Icon }) => (
            <Link key={label} href={href}
              className="card flex min-w-[128px] flex-col items-start gap-8 p-4 transition hover:shadow-[var(--shadow-lg)] md:min-w-0">
              <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
                <Icon size={20} strokeWidth={2} /></span>
              <span className="font-semibold tracking-tight">{label}</span>
            </Link>))}
        </div>
      </div>
    </section>

    <section className="container py-14">
      <div className="flex items-end justify-between gap-4">
        <div><p className="eyebrow">Current inventory</p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight">Recently added</h2></div>
        {products.length > 0 && (
          <Link href="/inventory" className="flex shrink-0 items-center gap-1 font-semibold text-[var(--brand)]">
            View all <ArrowRight size={16} /></Link>)}
      </div>
      {products.length
        ? <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 8).map(p => <ProductCard key={p.slug} product={p} />)}</div>
        : <div className="card mt-7 grid justify-items-center gap-3 px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--text-3)]">
              <PackageSearch size={26} strokeWidth={1.7} /></span>
            <h3 className="text-xl font-semibold tracking-tight">Fresh inventory is being tested</h3>
            <p className="muted max-w-md">
              New devices are checked and photographed before listing, so nothing is live right now.
              Check back soon — or sell us your device in the meantime.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link href="/sell" className="btn">Sell Your Tech</Link>
              <a href="mailto:digitaldenaustin@gmail.com?subject=Looking%20for%20a%20device"
                className="btn-ghost">Ask about a device</a>
            </div>
          </div>}
    </section>

    <section className="container pb-14">
      <div className="grid gap-4 md:grid-cols-3">
        {PROMISES.map(({ Icon, title, body }) => (
          <div key={title} className="card p-6">
            <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon size={20} strokeWidth={2} /></span>
            <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
            <p className="muted mt-1.5 text-[15px] leading-6">{body}</p>
          </div>))}
      </div>
      <div className="card mt-4 grid gap-8 p-6 md:grid-cols-2 md:p-8">
        <div>
          <h3 className="text-xl font-semibold tracking-tight">How pickup works</h3>
          <ol className="muted mt-3 grid list-decimal gap-2 pl-5 leading-7">
            <li>Message us about the item you want.</li>
            <li>Agree on a pickup time and place in the Austin area — the exact location is shared once pickup is arranged.</li>
            <li>Inspect and test the exact item.</li>
            <li>Pay cash. No shipping, no surprises.</li>
          </ol>
        </div>
        <div>
          <h3 className="text-xl font-semibold tracking-tight">Good to know</h3>
          <ul className="muted mt-3 grid gap-2 leading-7">
            <li><b className="text-[var(--text)]">Can I test before buying?</b> Yes — encouraged at pickup.</li>
            <li><b className="text-[var(--text)]">Are phones unlocked?</b> Only listings marked “No SIM Restrictions” are verified factory unlocked.</li>
            <li><b className="text-[var(--text)]">Holds or trades?</b> No holds, no trades — first come, first served, firm prices.</li>
          </ul>
        </div>
      </div>
      <div className="card mt-4 p-6 md:p-8">
        <p className="eyebrow">Service area</p>
        <h3 className="mt-1.5 text-xl font-semibold tracking-tight">
          Serving Austin and surrounding communities</h3>
        <p className="muted mt-2 max-w-3xl leading-7">
          We buy and sell locally within a 60-mile radius of Austin, including {SERVICE_AREA_LIST} and surrounding areas.
          Pickup is arranged individually for each transaction, and the exact pickup
          location is shared once a pickup is arranged.</p>
      </div>
      <div className="mt-4 overflow-hidden rounded-[20px] p-8 text-white md:p-12"
        style={{ background: "linear-gradient(135deg,#101828,#1e3a8a)" }}>
        <div className="grid items-center gap-7 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Have a device to sell?</h2>
            <p className="mt-2.5 max-w-xl text-[15px] leading-6 text-slate-300">
              Send the model, condition, photos and your asking price for a straightforward
              local offer. Cash after inspection — no shipping, no complicated trade-in process.</p>
          </div>
          <Link href="/sell" className="btn shrink-0"
            style={{ background: "#fff", color: "#101828", minHeight: 52, paddingInline: 26 }}>
            Sell Your Tech</Link>
        </div>
      </div>
    </section>
  </>);
}

export default function Home() {
  return (<StorefrontShell><HomeContent /></StorefrontShell>);
}
