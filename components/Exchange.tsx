"use client";
import { ShieldCheck } from "lucide-react";
import { useLang } from "./Language";
export function Exchange({
  seller = false,
  full = false,
}: {
  seller?: boolean;
  full?: boolean;
}) {
  const es = useLang().lang === "es";
  const terms = es
    ? "VENTA FINAL · TAL CUAL · SIN GARANTÍA DE DIGITALDEN"
    : "FINAL SALE · AS IS · NO DIGITALDEN WARRANTY";
  const sale = es
    ? "Prueba el artículo antes de pagar. No hay devoluciones ni cambios voluntarios. En la medida permitida por ley, excluimos garantías implícitas de comerciabilidad e idoneidad para un fin particular. Se respetan los derechos irrenunciables y las garantías expresas aplicables."
    : "Inspect and test before paying. No voluntary returns or exchanges. To the extent permitted by law, DigitalDen disclaims implied warranties of merchantability and fitness for a particular purpose. Nonwaivable rights and applicable express warranties remain in effect.";
  const offer = es
    ? "El rango es orientativo. Tras inspección podemos corregirlo o rechazar la compra. Solo aceptamos bienes propios, pagados y sin bloqueos de cuenta."
    : "Estimates may change after inspection. We can correct an error or decline a purchase. You must own the device outright and clear account locks before payment.";
  const safe = es
    ? "Acordamos por mensaje un lugar cómodo y seguro. Pago en efectivo y en persona, sin nada por adelantado."
    : "We agree on a convenient, safe place by text. Cash in person, with nothing to pay ahead.";
  if (!full)
    return (
      <aside className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 p-4 text-sm leading-6">
        <strong className="flex gap-2 items-center">
          <ShieldCheck size={20} className="shrink-0" />
          {seller ? (es ? "Antes de vender" : "Before you sell") : terms}
        </strong>
        <p>{seller ? offer : sale}</p>
        <p>{safe}</p>
        <a
          href="/safety"
          target="_blank"
          rel="noopener"
          className="underline font-semibold"
        >
          {es
            ? "Cómo son los intercambios"
            : "How exchanges work"}{" "}
          ↗
        </a>
      </aside>
    );
  const sections = es
    ? [
        [
          "Antes de acordar",
          offer +
            " Ninguna solicitud garantiza precio, reserva, cita, existencia o compra. Podemos corregir precios y descripciones antes del acuerdo. Ambas partes deben aceptar los cambios.",
        ],
        [
          "Lugar y pago",
          safe +
            " Las zonas de intercambio de la policía y los lugares públicos concurridos funcionan bien, sobre todo de día. Cuenta el efectivo antes de entregar el artículo.",
        ],
        [
          "Sencillo y seguro",
          "Solo pagamos y cobramos en efectivo y en persona. Nunca pedimos contraseñas, códigos, tarjetas de regalo ni pagos por adelantado. Puedes parar en cualquier momento. Si recibes un mensaje inesperado en nuestro nombre, llama o escribe al (512) 593-7387.",
        ],
        [
          "Propiedad y privacidad",
          "No aceptamos artículos robados, perdidos, falsificados, financiados con saldo, bloqueados o con gestión empresarial activa. Podemos pedir prueba de compra en persona. No subas IMEI, números de serie ni datos personales en fotos. Haz una copia de seguridad y elimina tus cuentas y datos tú mismo antes de la entrega.",
        ],
        [terms, sale],
        [
          "Cambios",
          "Estas reglas pueden actualizarse para futuras operaciones. Los cambios no alteran acuerdos anteriores.",
        ],
      ]
    : [
        [
          "Before agreeing",
          offer +
            " A request never guarantees a price, reservation, appointment, availability or purchase. Prices, specifications and listing errors may be corrected before agreement. Both sides must agree to any revised terms.",
        ],
        [
          "Meet and pay safely",
          safe +
            " Police exchange zones and busy public places work well, especially in daylight. Count the cash before handing over the device.",
        ],
        [
          "Keeping it simple and safe",
          "We only pay and take cash in person. We never ask for passwords, one-time codes, gift cards or payment ahead. You can stop at any time. If you get an unexpected message in our name, call or text (512) 593-7387.",
        ],
        [
          "Ownership and privacy",
          "No lost, stolen, counterfeit, unpaid, blacklisted or organization-controlled devices. Proof of ownership may be requested in person. Keep personal data, serial numbers and IMEIs out of uploads. Back up first. Remove accounts yourself and erase personal data before handoff. Disclose damage, repairs and missing parts.",
        ],
        [terms, sale],
        [
          "Corrections and updates",
          "These rules may change for future transactions. Updates do not retroactively change completed agreements.",
        ],
      ];
  return (
    <article className="container max-w-2xl mx-auto py-10 pb-40">
      <h1 className="font-bold text-3xl">
        {es ? "Intercambios seguros" : "Safe local exchanges"}
      </h1>
      {sections.map(([title, body]) => (
        <section key={title} className="card p-5 mt-4">
          <h2 className="font-bold mb-2">{title}</h2>
          <p className="leading-7">{body}</p>
        </section>
      ))}
    </article>
  );
}
