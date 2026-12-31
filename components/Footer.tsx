"use client";
import Link from "next/link";
import { MapPin, ClipboardCheck, Eye } from "lucide-react";
import { SERVICE_AREA_LIST, CONTACT, smsLink } from "@/lib/brand";
import { Logo } from "@/components/Logo";
import { useLang } from "@/components/Language";
export function Footer() {
  const { t, cat, lang } = useLang();
  return (
    <footer className="page-pad-bottom mt-12 border-t border-[var(--line)] bg-[var(--surface)] md:pb-10">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <span className="text-lg font-bold tracking-tight">DigitalDen</span>
          </div>
          <p className="muted mt-3 max-w-sm text-[17px]">
            {t("footerTagline")}</p>
          <div className="mt-5 grid gap-2 text-[16px] font-medium text-[var(--text-2)]">
            <span className="flex items-center gap-2"><MapPin size={16} className="text-[var(--brand)]" />{t("footerServing")}</span>
            <span className="flex items-center gap-2"><ClipboardCheck size={16} className="text-[var(--brand)]" />{t("footerTested")}</span>
            <span className="flex items-center gap-2"><Eye size={16} className="text-[var(--brand)]" />{t("footerInspect")}</span>
          </div>
        </div>
        <nav className="grid grid-cols-2 content-start gap-x-4 text-[17px] font-medium md:grid-cols-1" aria-label="Footer">
          <span className="label col-span-full mb-1">{t("shop")}</span>
          <Link href="/inventory" className="hover:text-[var(--brand)]">{t("buyTech")}</Link>
          <Link href="/safety">{lang==="es"?"Reglas de seguridad":"Safety & terms"}</Link>
          <Link href="/terms" className="hover:text-[var(--brand)]">{lang==="es"?"Términos":"Terms"}</Link>
          <Link href="/privacy" className="hover:text-[var(--brand)]">{lang==="es"?"Privacidad":"Privacy"}</Link>
          <Link href="/sell" className="hover:text-[var(--brand)]">{t("sellTech")}</Link>
          <Link href="/inventory?category=Phones" className="hover:text-[var(--brand)]">{cat("Phones")}</Link>
          <Link href="/sell/iphone-austin" className="hover:text-[var(--brand)]">{lang==="es"?"Precios iPhone":"iPhone prices"}</Link>
          <Link href="/contact" className="hover:text-[var(--brand)]">{lang==="es"?"Contacto":"Contact"}</Link>
          <Link href="/inventory?category=Gaming" className="hover:text-[var(--brand)]">{cat("Gaming")}</Link>
        </nav>
        <div className="grid content-start gap-x-4 gap-y-1 text-[17px]">
          <span className="label mb-1">{t("contact")}</span>
          <a href={CONTACT.tel} className="font-medium hover:text-[var(--brand)]">{lang === "es" ? "Llamar" : "Call"} {CONTACT.phoneDisplay}</a><a href={smsLink(lang === "es" ? "Hola, tengo una pregunta." : "Hi, I have a question.")} className="font-medium hover:text-[var(--brand)]">{lang === "es" ? "Escríbenos" : "Text Us"} {CONTACT.phoneDisplay}</a><a href={CONTACT.mailto} className="font-medium hover:text-[var(--brand)]">
            {CONTACT.email}</a>
          <a href="https://www.facebook.com/ShopDigitalDen" target="_blank" rel="noreferrer" className="font-medium hover:text-[var(--brand)]">Facebook</a>
          <a href="https://www.instagram.com/shopdigitaldenatx/" target="_blank" rel="noreferrer" className="font-medium hover:text-[var(--brand)]">Instagram @shopdigitaldenatx</a>
          <span className="muted">{t("cashLine")}</span>
          <span className="muted">{t("pickupNote")}</span>
          <span className="faint mt-4 text-sm">© 2026 DigitalDen · dgtechworld.com</span>
        </div>
      </div>
      <div className="container border-t border-[var(--line)] py-6">
        <p className="faint text-sm leading-6">
          <span className="font-semibold text-[var(--text-2)]">{t("serviceArea")}:</span>{" "}
          {SERVICE_AREA_LIST}{lang==="es"?" y zonas cercanas, a 60 millas de Austin.":" and surrounding areas, within a 60-mile radius of Austin."}</p>
      </div>
    </footer>);
}
