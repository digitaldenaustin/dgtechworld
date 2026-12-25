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
    ? "Solo efectivo en persona en un sitio público acordado y con personal. Sin anticipos, envíos, enlaces de pago ni códigos."
    : "Cash in person at an agreed, staffed public location only. No deposits, deliveries, payment links or verification codes.";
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
            ? "Reglas y prevención de estafas"
            : "Exchange rules & scam prevention"}{" "}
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
            " Solo de día en una zona policial de intercambio con personal o dentro de un banco o tienda de telefonía abiertos con permiso. Nunca en domicilios ni vehículos. Cuenta y verifica el efectivo antes de entregar el artículo.",
        ],
        [
          "Si algo parece sospechoso",
          "Rechaza cheques, capturas de pago, sobrepagos, reembolsos a terceros, tarjetas regalo, mensajeros y cambios de lugar de última hora. No escanees códigos QR ni compartas claves, códigos de acceso o documentos. Si te presionan, cancela.",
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
            " Daylight only. Use a staffed police exchange area or meet inside an open bank or carrier store with permission. No homes, vehicles or last-minute location changes. Count and verify cash before releasing the device.",
        ],
        [
          "Walk away from pressure",
          "Reject checks, payment screenshots, overpayments, requests to refund a third party, gift cards and couriers. Never scan a stranger’s QR code, install remote access software or share passwords, one-time codes or identity documents. Stop if anything feels wrong. Verify unexpected requests directly at (512) 593-7387.",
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
