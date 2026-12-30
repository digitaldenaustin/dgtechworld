"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Tags, LayoutDashboard, Package, Receipt, Wallet, Users, Megaphone, Store,
  Plus, Sun, Moon, Ellipsis, X, HandCoins, FileText, Wrench, Radar, CalendarCheck, Inbox, Bot, ChartNoAxesColumn } from "lucide-react";

const NAV = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/today", label: "Today", Icon: CalendarCheck },
  { href: "/admin/inventory", label: "Inventory", Icon: Package },
  { href: "/admin/sales", label: "Sales & Purchases", Icon: Receipt },
  { href: "/admin/expenses", label: "Expenses", Icon: Wallet },
  { href: "/admin/customers", label: "Customers", Icon: Users },
  { href: "/admin/ads", label: "Advertising", Icon: Megaphone },
  { href: "/admin/tools", label: "Phase 3 Tools", Icon: Wrench },
  { href: "/admin/marketing", label: "Marketing", Icon: Megaphone },
  { href: "/admin/inbox", label: "Inbox", Icon: Inbox },
  { href: "/admin/waitlist", label: "Waitlist", Icon: Users },
  { href: "/admin/traffic", label: "Traffic", Icon: ChartNoAxesColumn },
  { href: "/admin/distribution", label: "Cross-posting", Icon: Megaphone },
  { href: "/admin/agents", label: "Agents", Icon: Bot },
  { href: "/admin/pricing", label: "Trade-in pricing", Icon: Tags },
  { href: "/admin/buyback", label: "Buyback", Icon: HandCoins },
  { href: "/admin/sourcing", label: "Sourcing", Icon: Radar },
];
const QUICK = [
  { href: "/admin/inventory#quick-add", label: "Add product", Icon: Plus },
  { href: "/admin/sales#add-purchase", label: "Add purchase", Icon: Package },
  { href: "/admin/sales#record-sale", label: "Record sale", Icon: HandCoins },
  { href: "/admin/expenses#add-expense", label: "Add expense", Icon: Wallet },
  { href: "/admin/inventory#listing-generator", label: "Generate listing", Icon: FileText },
];
const isDev = process.env.NODE_ENV === "development";

export function AdminShell({ email, mode, children }:
  { email: string; mode: string; children: React.ReactNode }) {
  const path = usePathname();
  const [dark, setDark] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  useEffect(() => { setMore(false); }, [path]);
  const toggle = () => { const d = !dark; setDark(d);
    document.documentElement.classList.toggle("dark", d);
    try { localStorage.setItem("dda-theme", d ? "dark" : "light"); } catch {} };
  const current = (href: string) =>
    (href === "/admin" ? path === href : path.startsWith(href)) ? "page" as const : undefined;
  const themeBtn = (
    <button onClick={toggle} className="icon-btn" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
      {dark ? <Sun size={20} /> : <Moon size={20} />}</button>);

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh overflow-y-auto w-[264px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)] px-4 py-5 md:flex">
          <div className="flex items-center gap-3 px-2">
            <Logo size={40} />
            <span className="leading-tight">
              <span className="block font-bold tracking-tight">DigitalDen OS</span>
              <span className="faint block text-[12px] font-medium">
                {isDev && mode === "dev" ? "Development" : "Serving Austin and surrounding communities"}</span>
            </span>
          </div>
          <Link href="/admin/inventory#quick-add" className="btn mt-6 w-full">
            <Plus size={18} />Add product</Link>
          <nav className="mt-6 grid gap-0.5" aria-label="Admin">
            {NAV.map(({ href, label, Icon }) => (
              <Link key={href} href={href} aria-current={current(href)} className="nav-item">
                <Icon size={19} strokeWidth={2} />{label}</Link>))}
          </nav>
          <div className="mt-7 px-2"><span className="label">Quick actions</span></div>
          <nav className="mt-1.5 grid gap-0.5" aria-label="Quick actions">
            {QUICK.slice(1).map(({ href, label, Icon }) => (
              <Link key={href} href={href} className="nav-item !py-2 text-[14.5px]">
                <Icon size={17} strokeWidth={2} />{label}</Link>))}
          </nav>
          <div className="mt-auto border-t border-[var(--line)] pt-4">
            <Link href="/" className="nav-item"><Store size={19} strokeWidth={2} />View storefront</Link>
            <div className="mt-2 flex items-center justify-between gap-2 px-2">
              <span className="faint min-w-0 truncate text-[13px]">{email}</span>{themeBtn}
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-40 border-b border-[var(--line)] md:hidden"
            style={{ background: "color-mix(in srgb, var(--surface) 90%, transparent)",
              backdropFilter: "saturate(1.6) blur(16px)", WebkitBackdropFilter: "saturate(1.6) blur(16px)",
              paddingTop: "env(safe-area-inset-top)" }}>
            <div className="flex h-14 items-center justify-between px-4">
              <span className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-[9px] text-sm font-bold text-white"
                  style={{ background: "linear-gradient(145deg,#2563eb,#1e40af)" }}>D</span>
                <b className="tracking-tight">DigitalDen OS</b>
              </span>
              {themeBtn}
            </div>
          </header>
          <main className="page-pad-bottom mx-auto w-full max-w-[1100px] px-4 pt-5 md:px-8 md:pt-8">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="bottom-nav grid grid-cols-5 md:hidden" aria-label="Admin mobile">
        <Link href="/admin" aria-current={current("/admin")}>
          <LayoutDashboard size={21} strokeWidth={2.1} />Home</Link>
        <Link href="/admin/inventory" aria-current={current("/admin/inventory")}>
          <Package size={21} strokeWidth={2.1} />Inventory</Link>
        <Link href="/admin/inventory#quick-add" aria-label="Add product" className="!pt-1">
          <span className="grid h-11 w-11 place-items-center rounded-full text-white shadow-[var(--shadow-lg)]"
            style={{ background: "var(--brand)" }}><Plus size={22} strokeWidth={2.4} /></span>
          <span className="sr-only">Add</span></Link>
        <Link href="/admin/distribution" aria-current={current("/admin/distribution")}>
          <Megaphone size={21} strokeWidth={2.1} />Cross-post</Link>
        <button onClick={() => setMore(true)} aria-haspopup="dialog">
          <Ellipsis size={21} strokeWidth={2.1} />More</button>
      </nav>

      {more && (<>
        <div className="sheet-backdrop md:hidden" onClick={() => setMore(false)} />
        <div className="sheet md:hidden" role="dialog" aria-modal="true" aria-label="More actions">
          <div className="sheet-grab" />
          <div className="mb-2 flex items-center justify-between">
            <b className="text-lg tracking-tight">More</b>
            <button className="icon-btn" onClick={() => setMore(false)} aria-label="Close"><X size={20} /></button>
          </div>
          <nav className="grid gap-0.5" aria-label="More">
            {[...NAV.slice(3), { href: "/", label: "View storefront", Icon: Store }].map(({ href, label, Icon }) => (
              <Link key={href} href={href} aria-current={current(href)} className="nav-item !py-3">
                <Icon size={20} strokeWidth={2} />{label}</Link>))}
          </nav>
          <div className="mt-4 border-t border-[var(--line)] pt-4"><span className="label">Quick actions</span></div>
          <nav className="mt-1.5 grid gap-0.5" aria-label="Quick actions">
            {QUICK.slice(1).map(({ href, label, Icon }) => (
              <Link key={href} href={href} className="nav-item !py-3">
                <Icon size={20} strokeWidth={2} />{label}</Link>))}
          </nav>
          <p className="faint mt-5 truncate text-[13px]">{email}</p>
        </div>
      </>)}
    </div>);
}
