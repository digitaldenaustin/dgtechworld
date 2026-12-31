"use client";
import Link from "next/link";
import { HandCoins, MessageSquareText, Phone, ShoppingBag } from "lucide-react";
import { CONTACT, smsLink } from "@/lib/brand";
import { useLang } from "./Language";
/** Shown for a wrong link or an item that has sold. */
export function NotFoundHelp() {
  const L = (en: string, es: string) => (lang === "es" ? es : en), { lang } = useLang();
  return (
    <section className="container max-w-2xl py-12 md:py-20">
      <h1 className="text-[32px] font-bold leading-tight tracking-tight md:text-4xl">{L("We can’t find that page", "No encontramos esa página")}</h1>
      <p className="muted mt-3 text-[18px]">{L("The link may be old, or the item may have sold. Here’s where to go next.", "Puede ser un enlace viejo o un artículo ya vendido. Puedes seguir por aquí.")}</p>
      <div className="mt-7 grid gap-3 [&>a]:min-h-[60px] [&>a]:!justify-start [&>a]:!px-5 [&>a]:!text-[18px]">
        <Link className="btn" href="/inventory"><ShoppingBag size={21} aria-hidden />{L("See what’s for sale", "Ver lo que hay a la venta")}</Link>
        <Link className="btn-ghost" href="/sell"><HandCoins size={21} aria-hidden />{L("Get a cash quote", "Ver cuánto vale tu equipo")}</Link>
        <a className="btn-ghost" href={smsLink(L("Hi, I have a question.", "Hola, tengo una pregunta."))}><MessageSquareText size={21} aria-hidden />{L("Text us", "Escríbenos")} {CONTACT.phoneDisplay}</a>
        <a className="btn-ghost" href={CONTACT.tel}><Phone size={21} aria-hidden />{L("Call us", "Llámanos")} {CONTACT.phoneDisplay}</a>
      </div>
    </section>
  );
}
