"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, HandCoins, MessageSquareText, Phone, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LangToggle, useLang } from "@/components/Language";
import { CONTACT, smsLink } from "@/lib/brand";

export function Header() {
  const path = usePathname();
  const { t, lang } = useLang();
  const current = (href: string) => path === href ? "page" as const : undefined;
  const navLink = "whitespace-nowrap rounded-[10px] px-2.5 py-2 text-[15px] font-semibold text-[#101828] transition hover:bg-[#f1f2f4] aria-[current=page]:text-[#1d4ed8]";
  return (<>
    <header className="sticky top-0 z-50 border-b border-[#e8eaee] bg-white text-[#101828]"
      style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="container flex min-h-16 items-center gap-3 py-2 lg:gap-5">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="DigitalDen home">
          <Logo size={40} />
          <span className="text-[19px] font-bold tracking-tight">DigitalDen</span>
        </Link>
        <form action="/inventory" role="search" className="hidden min-w-0 flex-1 items-center gap-2 rounded-xl bg-[#f4f5f7] px-3.5 md:flex md:max-w-md lg:max-w-lg">
          <Search size={18} className="shrink-0 text-[#667085]" aria-hidden />
          <input type="search" name="search" aria-label={t("search")}
            placeholder={lang === "es" ? "Buscar teléfonos, laptops, consolas…" : "Search phones, laptops, consoles…"}
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#667085]" />
        </form>
        <nav className="ml-auto hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          <Link href="/inventory" aria-current={current("/inventory")} className={navLink}>{t("buyTech")}</Link>
          <Link href="/sell" aria-current={current("/sell")} className={navLink}>{t("sellTech")}</Link>
          <Link href="/request-device" aria-current={current("/request-device")} className={navLink}>
            {lang === "es" ? "Solicitar un equipo" : "Request a device"}</Link>
          <Link href="/sell/iphone-austin" aria-current={current("/sell/iphone-austin")} className={navLink + " hidden xl:block"}>
            {lang === "es" ? "Precios iPhone" : "iPhone prices"}</Link>
          <Link href="/contact" aria-current={current("/contact")} className={navLink + " hidden xl:block"}>
            {lang === "es" ? "Contacto" : "Contact"}</Link>
        </nav>
        <a href={CONTACT.tel} aria-label={`Call ${CONTACT.phoneDisplay}`}
          className="ml-auto hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold hover:text-[#1d4ed8] min-[900px]:flex lg:ml-0">
          <Phone size={16} aria-hidden />{CONTACT.phoneDisplay}</a>
        <span className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">
          <a className="grid size-11 place-items-center min-[900px]:hidden" href={CONTACT.tel} aria-label={CONTACT.phoneDisplay}><Phone size={19} /></a>
          <LangToggle />
        </span>
      </div>
      <div className="container pb-2.5 md:hidden">
        <form action="/inventory" role="search" className="flex items-center gap-2 rounded-xl bg-[#f4f5f7] px-3.5">
          <Search size={18} className="shrink-0 text-[#667085]" aria-hidden />
          <input type="search" name="search" aria-label={t("search")}
            placeholder={lang === "es" ? "Buscar teléfonos, laptops, consolas…" : "Search phones, laptops, consoles…"}
            className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#667085]" />
        </form>
      </div>
    </header>
    <nav className="bottom-nav grid grid-cols-4 min-[600px]:hidden" aria-label="Mobile">
      <Link href="/" aria-current={current("/")}><Home size={21} strokeWidth={2.1} />{t("home")}</Link>
      <Link href="/inventory" aria-current={current("/inventory")}><LayoutGrid size={21} strokeWidth={2.1} />{t("buyTech")}</Link>
      <Link href="/sell" aria-current={current("/sell")}><HandCoins size={21} strokeWidth={2.1} />{t("sellTech")}</Link>
      <a href={smsLink(lang === "es" ? "Hola, tengo una pregunta." : "Hi, I have a question.")}><MessageSquareText size={21} strokeWidth={2.1} />{lang === "es" ? "Escríbenos" : "Text Us"}</a>
    </nav>
  </>);
}
