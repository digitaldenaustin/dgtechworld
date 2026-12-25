"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, HandCoins, MessageSquareText, Phone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LangToggle, useLang } from "@/components/Language";import { CONTACT, smsLink } from "@/lib/brand";

const NAV = [
  { href: "/inventory", key: "buyTech" },
  { href: "/sell", key: "sellTech" },
] as const;
export function Header() {
  const path = usePathname();
  const { t, lang } = useLang();
  const current = (href: string) => path === href ? "page" as const : undefined;
  return (<>
    <header className="sticky top-0 z-50 border-b border-white/10 text-white"
      style={{ background: "linear-gradient(180deg,#11161f 0%,#0b0f16 100%)",
        paddingTop: "env(safe-area-inset-top)" }}>
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="DigitalDen home">
          <span className="rounded-[12px] ring-1 ring-white/20"><Logo size={40} /></span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[17px] font-bold tracking-tight">DigitalDen</span>
            <span className="hidden text-[11px] font-medium text-slate-400 lg:block">
              {t("serving")}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-0.5 min-[600px]:flex lg:gap-1" aria-label="Primary">
          {NAV.map(n => (
            <Link key={n.href} href={n.href} aria-current={current(n.href)}
              className="rounded-[10px] px-2 py-2 text-sm min-[900px]:px-3.5 min-[900px]:text-[15px] font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white aria-[current=page]:text-white">
              {t(n.key)}</Link>))}
          <a href={CONTACT.tel} aria-label={`Call ${CONTACT.phoneDisplay}`}
            className="rounded-[10px] px-3.5 py-2 text-[15px] font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white">
            <Phone size={16} className="inline lg:mr-1" aria-hidden /><span className="hidden lg:inline">{CONTACT.phoneDisplay}</span></a>
        </nav>
        <span className="flex shrink-0 items-center gap-2">
          <LangToggle dark />
          <a className="grid size-11 place-items-center min-[600px]:hidden" href={CONTACT.tel} aria-label={CONTACT.phoneDisplay}><Phone size={19}/></a>
          <span className="hidden min-[1100px]:block"><Link href="/request-device" className="btn btn-sm" style={{ background:"#2563eb", color:"#fff" }}>
            {t("requestDevice")}</Link></span>
        </span>
      </div>
    </header>
    {/* Mobile bottom navigation (storefront) */}
    <nav className="bottom-nav grid grid-cols-4 text-slate-300 min-[600px]:hidden [&_a]:!text-slate-300 [&_a[aria-current=page]]:!text-white" style={{background:"rgba(11,15,22,.94)",borderTopColor:"rgba(255,255,255,.12)"}} aria-label="Mobile">
      <Link href="/" aria-current={current("/")}><Home size={21} strokeWidth={2.1} />{t("home")}</Link>
      <Link href="/inventory" aria-current={current("/inventory")}><LayoutGrid size={21} strokeWidth={2.1} />{t("buyTech")}</Link>
      <Link href="/sell" aria-current={current("/sell")}><HandCoins size={21} strokeWidth={2.1} />{t("sellTech")}</Link>
      <a href={smsLink(lang==="es"?"Hola, tengo una pregunta.":"Hi, I have a question.")}><MessageSquareText size={21} strokeWidth={2.1} />{lang==="es"?"Escríbenos":"Text Us"}</a>
    </nav>
  </>);
}
