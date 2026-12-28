import { StorefrontShell } from "@/components/StorefrontShell";
export const metadata = {
  title: "Terms of Service — DigitalDen Austin",
  description: "DigitalDen Austin terms: local cash buy/resell of used electronics, inspection before purchase, firm prices, service-area by appointment.",
  alternates: { canonical: "/terms" },
};
const sections: [string, string][] = [
  ["What DigitalDen is", "DigitalDen is a local buy-and-resell service for used consumer electronics in the Austin, Texas area, serving Austin and surrounding communities within about 60 miles. We operate by appointment as a service-area business. We do not operate a walk-in storefront, and no public street address is listed. Exact meeting details are shared only when a transaction is arranged."],
  ["Used electronics — inspect before you buy", "Items we sell are used unless a listing clearly says otherwise. Condition, included accessories, and known defects are described in each listing as accurately as we can. You may inspect and test an item before paying. Please verify the model, storage, carrier/unlock status, battery, and functions that matter to you at pickup, because listings can contain errors and availability changes quickly."],
  ["Prices, payment, and pickup", "Listed prices are firm unless we agree otherwise in writing. Payment is cash in person at pickup. We do not offer shipping, delivery, holds, trades, deposits, payment links, or financing unless we explicitly agree in writing for a specific transaction. Sales are first come, first served; an inquiry or message does not reserve an item."],
  ["Final sale", "After you inspect, test, and pay, the sale is final and the item is sold as-is, with no DigitalDen warranty and no voluntary returns or exchanges, except where non-waivable legal rights or an applicable express warranty apply. To the extent permitted by law, implied warranties of merchantability and fitness for a particular purpose are disclaimed."],
  ["Selling to DigitalDen", "If you offer a device for sale, any estimate is not a guaranteed price. Final offers depend on in-person inspection, testing, ownership, account locks, carrier/financing status, condition, and included accessories. You must own the device outright, remove your accounts and personal data, and disclose damage, repairs, and missing parts. We may decline any purchase."],
  ["Listings and availability", "Inventory, prices, photos, and descriptions may change or be corrected at any time before a transaction is agreed. An item shown online may already be sold. Confirm availability before traveling."],
  ["Safe exchanges", "Meet only at an agreed public, staffed location during daylight. Never share passwords, one-time codes, or identity documents with us; we will never ask for them. Verify unexpected requests by calling (512) 593-7387. See /safety for exchange rules."],
  ["Contact", "DigitalDen Austin — call or text (512) 593-7387, email digitaldenaustin@gmail.com, or use the forms at dgtechworld.com."],
  ["Changes", "These terms may be updated for future transactions. Updates do not change completed agreements."],
  ["Resumen en español", "DigitalDen compra y vende electrónicos usados en el área de Austin, con cita previa; no somos una tienda con local abierto al público. Los precios son firmes y el pago es en efectivo en persona. Puedes inspeccionar y probar el artículo antes de pagar. Después de pagar, la venta es final y tal cual, sin garantía de DigitalDen, salvo derechos legales que no se puedan renunciar. Si nos vendes un equipo, la oferta final depende de inspección, propiedad y bloqueos de cuenta. Contacto: (512) 593-7387, digitaldenaustin@gmail.com."],
];
export default function Page() {
  return (
    <StorefrontShell>
      <article className="container max-w-2xl mx-auto py-10 pb-40">
        <h1 className="font-bold text-3xl">Terms of Service</h1>
        <p className="muted mt-2">DigitalDen Austin · dgtechworld.com · Last updated December 27, 2026</p>
        {sections.map(([title, body]) => (
          <section key={title} className="card p-5 mt-4">
            <h2 className="font-bold mb-2">{title}</h2>
            <p className="leading-7">{body}</p>
          </section>
        ))}
      </article>
    </StorefrontShell>
  );
}
