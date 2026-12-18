"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, HandCoins, Mail } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LangToggle, useLang } from "@/components/Language";

const NAV = [
  { href: "/inventory", key: "buyTech" },
  { href: "/sell", key: "sellTech" },
] as const;
export function Header() {
  const path = usePathname();
  const { t } = useLang();
  const current = (href: string) => path === href ? "page" as const : undefined;
  return (<>
    <header className="sticky top-0 z-50 border-b border-[var(--line)]"
      style={{ background: "color-mix(in srgb, var(--surface) 88%, transparent)",
        backdropFilter: "saturate(1.6) blur(16px)", WebkitBackdropFilter: "saturate(1.6) blur(16px)",
        paddingTop: "env(safe-area-inset-top)" }}>
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Digital Den Austin home">
          <Logo size={40} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[17px] font-bold tracking-tight">Digital Den Austin</span>
            <span className="hidden text-[11px] font-medium text-[var(--text-3)] lg:block">
              {t("serving")}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map(n => (
            <Link key={n.href} href={n.href} aria-current={current(n.href)}
              className="rounded-[10px] px-3.5 py-2 text-[15px] font-semibold text-[var(--text-2)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)] aria-[current=page]:text-[var(--brand)]">
              {t(n.key)}</Link>))}
          <a href="mailto:digitaldenaustin@gmail.com"
            className="rounded-[10px] px-3.5 py-2 text-[15px] font-semibold text-[var(--text-2)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
            {t("contact")}</a>
        </nav>
        <span className="flex shrink-0 items-center gap-2">
          <LangToggle />
          <Link href="/inventory" className="btn btn-sm hidden sm:inline-flex" style={{ color: "#fff" }}>
            {t("shopInventory")}</Link>
        </span>
      </div>
    </header>
    {/* Mobile bottom navigation (storefront) */}
    <nav className="bottom-nav grid grid-cols-4 md:hidden" aria-label="Mobile">
      <Link href="/" aria-current={current("/")}><Home size={21} strokeWidth={2.1} />{t("home")}</Link>
      <Link href="/inventory" aria-current={current("/inventory")}><LayoutGrid size={21} strokeWidth={2.1} />{t("buyTech")}</Link>
      <Link href="/sell" aria-current={current("/sell")}><HandCoins size={21} strokeWidth={2.1} />{t("sellTech")}</Link>
      <a href="mailto:digitaldenaustin@gmail.com"><Mail size={21} strokeWidth={2.1} />{t("contact")}</a>
    </nav>
  </>);
}
