"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { dollars } from "@/lib/buyback";
import { generation, newestFirst, usePrices } from "@/lib/usePrices";
import { useLang } from "./Language";
const POPULAR = ["iPhone 17 Pro Max", "iPhone 16 Pro", "iPhone 15 Pro Max", "iPhone 14 Pro Max"];
const quoteLink = (model: string) => "/sell?model=" + encodeURIComponent(model);

/** Homepage strip: four popular models from the live price list. */
export function PopularPrices() {
  const { lang } = useLang();
  const L = (en: string, sp: string) => (lang === "es" ? sp : en);
  const { prices, status } = usePrices();
  const phones = prices.filter((p) => p.category === "iPhones").sort(newestFirst);
  const picks = [
    ...POPULAR.map((m) => phones.find((p) => p.model === m)).filter((p) => !!p),
    ...phones.filter((p) => !POPULAR.includes(p.model)),
  ].slice(0, 4);
  return (
    <section aria-label={L("What we pay for iPhones", "Lo que pagamos por iPhones")}>
      <div className="dd-section-title">
        <h2>{L("What we pay for iPhones", "Lo que pagamos por iPhones")}</h2>
        <Link href="/sell/iphone-austin" className="shrink-0">
          {L("All prices", "Todos los precios")} <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      {status === "ready" && picks.length === 0 || status === "offline" ? (
        <p className="muted">
          {L("Prices are taking a break. ", "Los precios no están disponibles ahora. ")}
          <Link href="/sell" className="font-semibold text-[#1d4ed8] underline">
            {L("Tell us about your phone", "Cuéntanos de tu teléfono")}
          </Link>
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(picks.length ? picks : [null, null, null, null]).map((p, i) =>
            p ? (
              <Link key={p.id} href={quoteLink(p.model)} className="grid gap-1.5 rounded-2xl bg-[#101828] p-4 text-white hover:bg-[#1d2939] sm:p-5">
                <span className="text-[17px] text-[#d0d5dd]">{p.model}</span>
                <strong className="text-[21px] leading-tight tracking-tight sm:text-[26px]">
                  {dollars(p.low)}–{dollars(p.high)}
                </strong>
                <span className="text-[17px] text-[#d0d5dd]">{L("Get my quote", "Ver mi estimación")} →</span>
              </Link>
            ) : (
              <div key={i} aria-hidden className="h-[122px] rounded-2xl bg-[#f1f2f4]" />
            ),
          )}
        </div>
      )}
      <p className="faint mt-3 text-[16px]">
        {L(
          "Estimates for unlocked, paid-off phones in good shape. Other phones are priced in person.",
          "Estimaciones para teléfonos liberados, pagados y en buen estado. Los demás se valoran en persona.",
        )}
      </p>
    </section>
  );
}

/** Full iPhone price list, used by the English and Spanish landing pages. */
export function IPhonePrices() {
  const { lang } = useLang();
  const L = (en: string, sp: string) => (lang === "es" ? sp : en);
  const { prices, status } = usePrices();
  const phones = prices.filter((p) => p.category === "iPhones").sort(newestFirst);
  const groups = [...new Set(phones.map((p) => generation(p.model)))];
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        {L("Sell your iPhone in Austin for cash", "Vende tu iPhone en Austin por efectivo")}
      </h1>
      <p className="muted mt-3 max-w-2xl text-[17px] leading-7">
        {L(
          "These are our estimated cash ranges for unlocked, paid-off phones with no cracks or issues. Tap your model for your own quote.",
          "Estos son nuestros rangos estimados en efectivo para teléfonos liberados, pagados y sin grietas ni problemas. Toca tu modelo para ver tu estimación.",
        )}
      </p>
      {status !== "ready" && (
        <p role="status" className="muted mt-6">
          {status === "loading"
            ? L("Loading prices…", "Cargando precios…")
            : L("Prices could not load. You can still ask for a quote below.", "No se pudieron cargar los precios. Aún puedes pedir una estimación abajo.")}
        </p>
      )}
      <div className="mt-4 grid gap-x-10 md:grid-cols-2">
        {groups.map((g) => (
          <section key={g} className="pt-5">
            <h2 className="border-b-2 border-[#101828] pb-2 text-[17px] font-bold">iPhone {g}</h2>
            {phones
              .filter((p) => generation(p.model) === g)
              .map((p) => (
                <Link key={p.id} href={quoteLink(p.model)} className="flex min-h-[52px] items-center gap-2.5 border-b border-[#e4e7ec] hover:bg-[#eff4ff]">
                  <span>{p.model}</span>
                  <strong className="ml-auto whitespace-nowrap text-lg tabular-nums">
                    {dollars(p.low)}–{dollars(p.high)}
                  </strong>
                  <span className="whitespace-nowrap text-[17px] font-semibold text-[#1d4ed8]">{L("Quote", "Ver")} →</span>
                </Link>
              ))}
          </section>
        ))}
      </div>
      <p className="faint mt-4 text-[16px]">
        {L(
          "Final price is confirmed after we look at the phone with you, and can go up or down.",
          "El precio final se confirma al revisar el teléfono contigo y puede subir o bajar.",
        )}
      </p>
      <section className="mt-10 rounded-3xl bg-[#f2f3f5] p-6 sm:p-8">
        <h2 className="text-2xl font-bold tracking-tight">{L("Don’t see your model?", "¿No ves tu modelo?")}</h2>
        <p className="muted mb-5 mt-2 max-w-2xl">
          {L(
            "We look at every other iPhone in person. Phones with cracks or other issues are priced in person too.",
            "Los demás iPhone los valoramos en persona. Los teléfonos con grietas u otros problemas también se valoran en persona.",
          )}
        </p>
        <Link href="/sell" className="btn">{L("Ask for a review", "Pedir una revisión")}</Link>
      </section>
    </>
  );
}

/** Short, friendly answers. Kept low-key on purpose. */
export function SellerFaq() {
  const es = useLang().lang === "es";
  const items: [string, string][] = es
    ? [
        ["¿Cómo son los encuentros?", "Acordamos por mensaje la hora y un lugar cómodo y seguro. Muchos prefieren una zona de intercambio de la policía o un lugar público concurrido. Probamos el dispositivo juntos y te pagamos en efectivo. No hay que pagar nada por adelantado y puedes cambiar de opinión en cualquier momento."],
        ["¿La estimación está garantizada?", "No. El precio final depende del estado, la batería, el funcionamiento, las reparaciones y la propiedad, y puede subir o bajar."],
        ["¿Cómo me pagan?", "En efectivo, en persona, después de revisar y probar el dispositivo contigo."],
        ["¿Puedo decir que no?", "Sí. No hay compromiso y te quedas con tu dispositivo."],
        ["¿Puedo enviarlo por correo?", "No. Solo nos vemos en persona, a no más de 60 millas de Austin."],
      ]
    : [
        ["How do meetups work?", "We agree on a time and a convenient, safe place by text. Many people like a police exchange zone or a busy public spot. We test the device together, then you get paid in cash. There is nothing to pay ahead, and you can change your mind at any time."],
        ["Is the estimate guaranteed?", "No. The final price depends on condition, battery health, function, repair history and ownership, and can go up or down."],
        ["How do I get paid?", "In cash, in person, after we inspect and test the device with you."],
        ["Can I say no?", "Yes. There is no obligation, and you keep your device."],
        ["Can I mail it in?", "No. We only meet in person, within 60 miles of Austin."],
      ];
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold tracking-tight">{es ? "Preguntas frecuentes" : "Common questions"}</h2>
      {items.map(([q, a]) => (
        <details key={q} className="border-b border-slate-200">
          <summary className="min-h-12 cursor-pointer py-3.5 font-semibold">{q}</summary>
          <p className="muted max-w-2xl pb-4">{a}</p>
        </details>
      ))}
    </section>
  );
}
