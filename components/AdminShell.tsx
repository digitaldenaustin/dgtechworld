"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChartNoAxesColumn, Ellipsis, House, MessageSquare, Moon, Package, Plus, Store, Sun, Tags, Wallet } from "lucide-react";
import { Logo } from "@/components/Logo";
import { DeskProvider, useDesk } from "@/components/desk/Desk";
import { isNew, isTestMessage } from "@/lib/desk";

const NAV = [
  { href: "/admin", label: "Home", Icon: House },
  { href: "/admin/items", label: "Items", Icon: Package },
  { href: "/admin/messages", label: "Messages", Icon: MessageSquare },
  { href: "/admin/money", label: "Money", Icon: Wallet },
  { href: "/admin/traffic", label: "Traffic", Icon: ChartNoAxesColumn },
  { href: "/admin/prices", label: "Quote prices", Icon: Tags },
  { href: "/admin/more", label: "More", Icon: Ellipsis },
];
const PHONE = [NAV[0], NAV[1], NAV[2], NAV[3], NAV[6]];

export function AdminShell({ email, mode, children }: { email: string; mode: string; children: React.ReactNode }) {
  return <DeskProvider><Shell email={email} mode={mode}>{children}</Shell></DeskProvider>;
}
function Shell({ email, mode, children }: { email: string; mode: string; children: React.ReactNode }) {
  const path = usePathname(), { desk, add } = useDesk();
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  const toggle = () => {
    const d = !dark;
    setDark(d);
    document.documentElement.classList.toggle("dark", d);
    try { localStorage.setItem("dda-theme", d ? "dark" : "light"); } catch {}
  };
  const known = NAV.slice(1, 6).some((n) => path.startsWith(n.href));
  const current = (href: string, phone = false) => {
    const on = href === "/admin" ? path === href : href === "/admin/more" ? path !== "/admin" && (!known || (phone && !PHONE.slice(1, 4).some((n) => path.startsWith(n.href)))) : path.startsWith(href);
    return on ? ("page" as const) : undefined;
  };
  const unread = desk.messages.filter((m) => isNew(m) && !isTestMessage(m)).length;
  const theme = <button onClick={toggle} className="icon-btn" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>{dark ? <Sun size={20} /> : <Moon size={20} />}</button>;
  const badge = (href: string, cls: string) => href === "/admin/messages" && unread > 0 && <span className={`rounded-full bg-amber-500 px-1.5 text-center text-xs font-bold leading-5 text-[#101828] ${cls}`} aria-label={`${unread} new`}>{unread}</span>;
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto flex max-w-[1360px]">
        <aside className="sticky top-0 hidden h-dvh w-[236px] shrink-0 flex-col overflow-y-auto border-r border-[var(--line)] px-4 py-5 md:flex">
          <Link href="/admin" className="flex items-center gap-3 px-2"><Logo size={38} /><b className="text-lg tracking-tight">DigitalDen</b></Link>
          <button className="btn mt-6 w-full" onClick={add}><Plus size={18} />Add item</button>
          <nav className="mt-6 grid gap-1" aria-label="Admin">{NAV.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={current(href)} className="nav-item"><Icon size={20} />{label}{badge(href, "ml-auto min-w-5")}</Link>)}</nav>
          <div className="mt-auto pt-6"><Link href="/" className="nav-item"><Store size={20} />Open the website</Link>
            <div className="mt-2 flex items-center justify-between gap-2 px-2"><span className="faint min-w-0 truncate text-[13px]">{mode === "dev" ? "Development" : email}</span>{theme}</div></div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex h-14 items-center justify-between border-b border-[var(--line)] px-4 md:hidden" style={{ marginTop: "env(safe-area-inset-top)" }}>
            <span className="flex items-center gap-2.5"><Logo size={32} /><b className="tracking-tight">DigitalDen</b></span>{theme}</header>
          <main className="page-pad-bottom mx-auto w-full max-w-[1100px] px-4 pt-5 md:px-8 md:pt-8">{children}</main>
        </div>
      </div>
      <nav className="bottom-nav grid grid-cols-5 md:hidden" aria-label="Admin on phone">{PHONE.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={current(href, true)} className="relative"><Icon size={21} />{label}{badge(href, "absolute right-[22%] top-0.5 min-w-5")}</Link>)}</nav>
    </div>
  );
}
