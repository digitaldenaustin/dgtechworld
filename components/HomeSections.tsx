"use client";
import { BuyingNow } from "./Buyback";
import { InstantQuote } from "./InstantQuote";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, Mail, MapPin, MessageSquareText, Phone, Plus, ShieldCheck, ShoppingBag } from "lucide-react";
import { FacebookIcon, InstagramIcon } from "./ContactIcons";
import { ProductCard } from "./ProductCard";
import { useLang } from "./Language";
import { CATEGORY_TILES } from "@/lib/categoryPhotos";
import { HERO_IMAGE } from "@/lib/heroImage";
import { CONTACT } from "@/lib/brand";
import type { Product } from "@/lib/types";

/* Approved Daylight homepage: white/silver, near-black type, royal-blue
   actions. Order: hero, trust, categories, recently added, sell/quote,
   how it works, FAQ. All existing workflows preserved. */
export function HomeSections({ products, unavailable }: { products: Product[]; unavailable?: boolean }) {
  const { t, lang } = useLang();
  const es = lang === "es";
  const recent = products.filter((p) => p.status === "available").slice(0, 8);
  const L = (en: string, sp: string) => (es ? sp : en);
  const catLabel = (key: string) =>
    key === "Phones" ? L("Phones", "Teléfonos")
    : key === "Gaming" ? L("Gaming", "Videojuegos")
    : key === "Computers" ? "Laptops"
    : key === "Cameras" ? L("Cameras", "Cámaras")
    : key === "Tablets" ? L("Tablets", "Tabletas")
    : key === "Wearables" ? L("Watches", "Relojes")
    : key === "Audio" ? "Audio"
    : L("VR & Glasses", "VR y gafas");

  return (
    <div className="container dd-market pb-10">
      {/* Hero — reference: copy left, full photo right; mobile photo first */}
      <section className="dd-day-hero mt-4 sm:mt-6">
        <div className="dd-day-hero-photo">
          <Image src={HERO_IMAGE} width={1440} height={810} priority unoptimized
            alt={L("Premium phone, foldable phones, laptop, game console with controller and smartwatch on a light studio table (illustrative image, not current inventory)",
                   "Teléfono premium, teléfonos plegables, laptop, consola con control y reloj inteligente en una mesa clara (imagen ilustrativa, no es inventario actual)")} />
        </div>
        <div className="dd-day-hero-copy">
          <p className="flex items-center gap-1.5 text-sm font-medium text-[#475467]">
            <MapPin size={15} className="text-[#1d4ed8]" aria-hidden />
            {L("Austin, TX · 60-mile service area", "Austin, TX · área de servicio de 60 millas")}
          </p>
          <h1><span>{L("Buy smarter.", "Compra mejor.")}</span><span>{L("Sell easier.", "Vende más fácil.")}</span></h1>
          <p className="dd-day-hero-sub">
            {L("Shop tested tech or get a cash estimate for your device. Meet locally by appointment.",
               "Compra equipo probado o recibe una estimación en efectivo por tu equipo. Encuentro local con cita.")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#instant-quote" className="btn min-h-[52px] px-6 text-[15px]">
              {L("Get an estimate", "Obtener estimación")} <ArrowRight size={17} aria-hidden />
            </a>
            <Link href="/inventory" className="btn-ghost min-h-[52px] px-6 text-[15px]">
              <ShoppingBag size={17} aria-hidden /> {L("Shop inventory", "Ver inventario")}
            </Link>
          </div>
        </div>
      </section>

      {/* Trust indicators */}
      <ul className="dd-trust" aria-label={L("How DigitalDen works", "Cómo funciona DigitalDen")}>
        <li><ShieldCheck size={19} aria-hidden />{L("Test before you pay", "Prueba antes de pagar")}</li>
        <li><Banknote size={19} aria-hidden />{L("Cash in person", "Efectivo en persona")}</li>
        <li><MapPin size={19} aria-hidden />{L("Public meetups", "Encuentros públicos")}</li>
      </ul>

      {/* Shop by category */}
      <section aria-label={t("shopByCategory")}>
        <div className="dd-section-title">
          <h2>{t("shopByCategory")}</h2>
          <Link href="/inventory">{t("viewAll")} <ArrowRight size={16} aria-hidden /></Link>
        </div>
        <nav className="dd-categories" aria-label={t("shopByCategory")}>
          {CATEGORY_TILES.map((c) => (
            <Link key={c.key} href={"/inventory?category=" + c.key}>
              <Image alt={es ? c.altEs : c.alt} width={360} height={360} unoptimized src={c.img} />
              <span>{catLabel(c.key)}</span>
            </Link>
          ))}
        </nav>
        <p className="faint mt-3 text-[13px]">
          {L("Category images are illustrative. Listings show the actual items.",
             "Las imágenes de categorías son ilustrativas. Cada anuncio muestra el artículo real.")}
        </p>
      </section>

      {/* Recently added */}
      {unavailable && (
        <p role="status" className="mt-5 rounded-2xl bg-amber-50 p-4 text-amber-950">
          {L("Inventory could not load.", "No se pudo cargar el inventario.")}{" "}
          <a className="underline" href="/inventory">{L("Try again", "Reintentar")}</a>
        </p>
      )}
      {recent.length > 0 && (
        <section>
          <div className="dd-section-title">
            <h2>{t("recentlyAdded")}</h2>
            <Link href="/inventory">{t("shopInventory")} <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <div className="dd-products">
            {recent.map((product) => <ProductCard key={product.slug} product={product} />)}
          </div>
        </section>
      )}

      {/* Sell your device + instant estimate */}
      <section className="mt-10" aria-label={L("Sell your device", "Vende tu equipo")}>
        <div className="dd-section-title">
          <h2>{L("Sell your device", "Vende tu equipo")}</h2>
          <Link href="/sell">{L("Full sell form", "Formulario completo")} <ArrowRight size={16} aria-hidden /></Link>
        </div>
        <p className="muted max-w-2xl text-[15px] leading-6">
          {L("Answer five quick questions for an estimated cash range. The final offer is confirmed only after we inspect and test the device with you — it can move up or down with the real condition.",
             "Responde cinco preguntas para un rango estimado en efectivo. La oferta final se confirma solo tras inspeccionar y probar el equipo contigo — puede subir o bajar según el estado real.")}
        </p>
        <InstantQuote />
        <p className="muted mt-3 flex items-start gap-2 text-[13px] leading-5">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#067647]" aria-hidden />
          {L("Estimates are not guaranteed offers. Final price depends on in-person inspection: condition (Like New → Good → Fair → Damaged), battery health, function, repair history and ownership. You can always decline and keep your device.",
             "Las estimaciones no son ofertas garantizadas. El precio final depende de la inspección en persona: estado (Como nuevo → Bueno → Regular → Dañado), batería, funcionamiento, reparaciones y propiedad. Siempre puedes rechazar y quedarte con tu equipo.")}
        </p>
        <div className="mt-5"><BuyingNow /></div>
      </section>

      {/* How buying and selling works */}
      <section className="mt-10" aria-label={L("How buying and selling works", "Cómo comprar y vender")}>
        <div className="dd-section-title"><h2>{L("How buying and selling works", "Cómo comprar y vender")}</h2></div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            [L("1 · Check the price", "1 · Revisa el precio"),
             L("Get an instant estimate to sell, or browse firm prices to buy.", "Obtén una estimación instantánea para vender, o mira precios firmes para comprar.")],
            [L("2 · Meet in Austin", "2 · Encuentro en Austin"),
             L("Message or call to arrange a staffed public meetup. Exact spot is shared once arranged.", "Escribe o llama para acordar un lugar público con personal. El punto exacto se comparte al acordarlo.")],
            [L("3 · Test, then cash", "3 · Prueba y efectivo"),
             L("Inspect and test together. Cash changes hands only when both sides are happy.", "Inspeccionen y prueben juntos. El efectivo cambia de manos solo si ambos están conformes.")],
          ].map(([h, b]) => (
            <li key={h} className="card p-5">
              <h3 className="font-bold">{h}</h3>
              <p className="muted mt-1.5 text-sm leading-6">{b}</p>
            </li>
          ))}
        </ol>
        <section className="dd-wanted">
          <div>
            <h2>{L("Looking for a specific device?", "¿Buscas otro modelo?")}</h2>
            <p className="muted">{L("Tell us the model and your budget. We’ll contact you if we find a match.", "Dinos el modelo y tu presupuesto. Te avisaremos si lo encontramos.")}</p>
          </div>
          <Link href="/request-device" className="btn">
            {L("Request a device", "Solicitar equipo")} <ArrowRight size={16} aria-hidden />
          </Link>
        </section>
      </section>

      {/* Contact */}
      <section className="card p-5 sm:p-6" aria-label={L("Contact DigitalDen", "Contacta a DigitalDen")}>
        <h2>{L("Talk to DigitalDen", "Habla con DigitalDen")}</h2>
        <p className="muted mt-1.5 text-sm leading-6">
          {L("Fastest reply: call or text. You can also message us on Facebook or Instagram, or send an email.",
             "Respuesta más rápida: llamada o mensaje de texto. También puedes escribirnos por Facebook o Instagram, o por correo.")}
        </p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <a href={`sms:${CONTACT.phoneE164}`} aria-label={`Text DigitalDen ${CONTACT.phoneDisplay}`} className="btn min-h-[56px] justify-start px-4">
            <MessageSquareText size={20} aria-hidden />
            <span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{L("Text message", "Mensaje de texto")}</span><span className="block">{CONTACT.phoneDisplay}</span></span>
          </a>
          <a href={CONTACT.tel} aria-label={`Call DigitalDen ${CONTACT.phoneDisplay}`} className="btn-ghost min-h-[56px] justify-start px-4">
            <Phone size={20} aria-hidden />
            <span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-70">{L("Call us", "Llámanos")}</span><span className="block">{CONTACT.phoneDisplay}</span></span>
          </a>
          <a href={CONTACT.mailto} aria-label={`Email DigitalDen ${CONTACT.email}`} className="btn-ghost min-h-[56px] justify-start px-4">
            <Mail size={20} aria-hidden />
            <span className="min-w-0 text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-70">{L("Email", "Correo")}</span><span className="block break-all">{CONTACT.email}</span></span>
          </a>
          <a href="https://www.instagram.com/shopdigitaldenatx/" target="_blank" rel="noreferrer" aria-label="Message DigitalDen on Instagram @shopdigitaldenatx" className="btn-ghost min-h-[56px] justify-start px-4">
            <span className="text-fuchsia-600"><InstagramIcon size={22} /></span>
            <span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-70">Instagram</span><span className="block">@shopdigitaldenatx</span></span>
          </a>
          <a href="https://www.facebook.com/ShopDigitalDen" target="_blank" rel="noreferrer" aria-label="Message DigitalDen on Facebook ShopDigitalDen" className="btn-ghost min-h-[56px] justify-start px-4">
            <span className="text-[#1877f2]"><FacebookIcon size={22} /></span>
            <span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-70">Facebook</span><span className="block">ShopDigitalDen</span></span>
          </a>
        </div>
      </section>

      {/* Pickup + FAQ */}
      <section className="dd-info">
        <div>
          <h2>{L("Local pickup", "Recogida local")}</h2>
          <p className="muted mt-3">
            {t("heroService")}{" "}
            {L("Confirm the price, availability and pickup time before you travel. Test the device before paying cash.",
               "Confirma la disponibilidad, el precio y la hora antes de salir. Prueba el equipo antes de pagar en efectivo.")}
          </p>
        </div>
        <div>
          <h2>{t("faq")}</h2>
          {[1, 2, 3, 4, 5].map((n) => (
            <details key={n} className="group border-b border-slate-200">
              <summary className="flex cursor-pointer items-center justify-between gap-2 py-4 font-semibold">
                {t(`faq${n}q` as "faq1q")}
                <Plus size={17} className="shrink-0 group-open:rotate-45" aria-hidden />
              </summary>
              <p className="muted pb-4">{t(`faq${n}a` as "faq1a")}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
