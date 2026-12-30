"use client";
import { CONTACT, smsLink } from "@/lib/brand";
import { SellerFaq } from "./IPhonePrices";
import { useLang } from "./Language";
export function ContactPage() {
  const es = useLang().lang === "es";
  const L = (en: string, sp: string) => (es ? sp : en);
  const ways = [
    [L("Text us", "Escríbenos"), CONTACT.phoneDisplay, smsLink(L("Hi DigitalDen! I have a question.", "¡Hola DigitalDen! Tengo una pregunta."))],
    [L("Call us", "Llámanos"), CONTACT.phoneDisplay, CONTACT.tel],
    ["Instagram", "@shopdigitaldenatx", "https://www.instagram.com/shopdigitaldenatx/"],
    ["Facebook", "ShopDigitalDen", "https://www.facebook.com/ShopDigitalDen"],
    [L("Email", "Correo"), CONTACT.email, CONTACT.mailto],
  ];
  return (
    <div className="container py-8 md:py-12">
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{L("Talk to DigitalDen", "Habla con DigitalDen")}</h1>
      <p className="muted mt-3 text-[17px]">{L("Text is the fastest way to reach us.", "Un mensaje de texto es lo más rápido.")}</p>
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
        {ways.map(([label, value, href], i) => (
          <a key={label} href={href} {...(href.startsWith("https") ? { target: "_blank", rel: "noreferrer" } : {})}
            className={"rounded-2xl border p-[18px] [overflow-wrap:anywhere] " + (i === 0 ? "border-[#1d4ed8] bg-[#1d4ed8] text-white hover:bg-[#1e40af]" : "border-[#e4e7ec] hover:border-[#1d4ed8]")}>
            <strong className="block text-lg">{label}</strong>
            {value}
          </a>
        ))}
      </div>
      <section className="mt-10 rounded-3xl bg-[#f2f3f5] p-6 sm:p-8">
        <h2 className="text-2xl font-bold tracking-tight">{L("Where we meet", "Dónde nos vemos")}</h2>
        <p className="muted mt-2 max-w-2xl">
          {L(
            "We serve Austin and communities within 60 miles, by appointment only. We agree on a convenient, safe place by text once a time is set.",
            "Atendemos Austin y comunidades a 60 millas a la redonda, solo con cita. Acordamos por mensaje un lugar cómodo y seguro al fijar la hora.",
          )}
        </p>
      </section>
      <SellerFaq />
    </div>
  );
}
