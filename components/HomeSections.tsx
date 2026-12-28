"use client";
import { BuyingNow } from "./Buyback";
import { InstantQuote } from "./InstantQuote";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, Check, Mail, MapPin, MessageSquareText, Phone, Plus, Search, ShieldCheck, ShoppingBag } from "lucide-react";
import { FacebookIcon, InstagramIcon } from "./ContactIcons";
import { ProductCard } from "./ProductCard";
import { useLang } from "./Language";
import { CATEGORY_TILES } from "@/lib/categoryPhotos";
import { HERO_IMAGE } from "@/lib/heroImage";
import { CONTACT } from "@/lib/brand";
import type { Product } from "@/lib/types";

/* Clean, original homepage: one clear choice (sell for cash / buy tested
   tech), the instant-quote estimator up front, live inventory, then
   contact. Estimate terms live inside InstantQuote and are summarized
   here so nobody mistakes an estimate for a guaranteed offer. */
export function HomeSections({ products, unavailable }: { products: Product[]; unavailable?: boolean }) {
  const { t, cat, lang } = useLang();
  const es = lang === "es";
  const recent = products.filter((p) => p.status === "available").slice(0, 8);
  const L = (en: string, sp: string) => (es ? sp : en);

  return (
    <div className="container dd-market pb-10">
      {/* Hero: plain words, two big choices */}
      <section className="mt-4 overflow-hidden rounded-3xl bg-[#0d1731] text-white sm:mt-6">
        <div className="grid items-center gap-2 lg:grid-cols-[1.05fr_.95fr]">
          <div className="p-6 sm:p-10">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-blue-200">
              <MapPin size={15} aria-hidden />
              {L("Austin & nearby · within 60 miles · by appointment", "Austin y alrededores · 60 millas · con cita")}
            </p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
              {L("Buy smarter.", "Compra mejor.")}
              <br />
              <span className="text-blue-300">{L("Sell easier.", "Vende fácil.")}</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-6 text-slate-200">
              {L(
                "Tested phones, consoles, laptops and more — bought and sold in person around Austin. Check the price, meet up, test it, then pay or get paid in cash.",
                "Teléfonos, consolas, laptops y más, probados — compra y venta en persona en el área de Austin. Revisa el precio, encuéntrate, pruébalo y paga o cobra en efectivo."
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#instant-quote" className="btn min-h-[48px] px-5 text-[15px]">
                <Banknote size={18} aria-hidden /> {L("Get an instant estimate", "Estimación instantánea")}
              </a>
              <Link href="/inventory" className="btn-ghost min-h-[48px] px-5 text-[15px]">
                <ShoppingBag size={18} aria-hidden /> {L("Shop available tech", "Ver equipos disponibles")}
              </Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-200">
              {[
                L("Cash in person", "Efectivo en persona"),
                L("Test before you pay", "Prueba antes de pagar"),
                L("No obligation to sell", "Sin compromiso de vender"),
              ].map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <Check size={15} className="text-emerald-300" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
          <Image
            src={HERO_IMAGE}
            alt={L("Premium flagship phone, foldable phones, laptop, game console with controller and smartwatch on a light studio table (illustrative image, not current inventory)", "Teléfono premium, teléfonos plegables, laptop, consola con control y reloj inteligente en una mesa de estudio clara (imagen ilustrativa, no es inventario actual)")}
            width={1440}
            height={810}
            priority
            unoptimized
            className="h-52 w-full object-cover sm:h-72 lg:h-full"
          />
        </div>
      </section>

      {/* Search */}
      <form action="/inventory" className="dd-find">
        <Search size={19} aria-hidden />
        <input type="search" name="search" aria-label={t("search")} placeholder={t("searchPlaceholder")} />
        <button>{t("search")}</button>
      </form>

      {/* Two paths */}
      <section className="grid gap-4 sm:grid-cols-2" aria-label={L("Buy or sell", "Comprar o vender")}>
        <div className="card p-5 sm:p-6">
          <p className="eyebrow">{L("Selling?", "¿Vendes?")}</p>
          <h2 className="mt-1.5">{L("See what your device could fetch", "Mira cuánto podrías recibir")}</h2>
          <p className="muted mt-2 text-sm leading-6">
            {L(
              "Answer five quick questions below for an estimated cash range. The final offer is confirmed only after we inspect and test the device with you — it can move up or down with the real condition.",
              "Responde cinco preguntas abajo para un rango estimado en efectivo. La oferta final se confirma solo tras inspeccionar y probar el equipo contigo — puede subir o bajar según el estado real."
            )}
          </p>
          <a href="#instant-quote" className="btn mt-4 min-h-[44px] px-4">
            {L("Start the estimate", "Empezar la estimación")} <ArrowRight size={16} aria-hidden />
          </a>
        </div>
        <div className="card p-5 sm:p-6">
          <p className="eyebrow">{L("Buying?", "¿Compras?")}</p>
          <h2 className="mt-1.5">{L("Pick tested tech, pay at pickup", "Elige equipo probado, paga al recoger")}</h2>
          <p className="muted mt-2 text-sm leading-6">
            {L(
              "Every listing shows the actual item and a firm price. Confirm availability, meet in the Austin area, inspect and test it yourself, then pay cash. No shipping, no holds.",
              "Cada anuncio muestra el artículo real y un precio firme. Confirma disponibilidad, encuéntrate en el área de Austin, inspecciónalo y pruébalo, y paga en efectivo. Sin envíos ni apartados."
            )}
          </p>
          <Link href="/inventory" className="btn mt-4 min-h-[44px] px-4">
            {L("Browse inventory", "Ver inventario")} <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>

      {/* Instant quote estimator (includes full estimate/inspection terms) */}
      <InstantQuote />
      <p className="muted mt-3 flex items-start gap-2 text-[13px] leading-5">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden />
        {L(
          "Estimates are not guaranteed offers. Final price depends on in-person inspection: condition (Like New → Good → Fair → Damaged), battery health, function, repair history and ownership. You can always decline and keep your device.",
          "Las estimaciones no son ofertas garantizadas. El precio final depende de la inspección en persona: estado (Como nuevo → Bueno → Regular → Dañado), batería, funcionamiento, reparaciones y propiedad. Siempre puedes rechazar y quedarte con tu equipo."
        )}
      </p>

      {/* Categories */}
      <section aria-label={t("shopByCategory")}>
        <div className="dd-section-title">
          <h2>{t("shopByCategory")}</h2>
          <Link href="/inventory">{t("viewAll")} <ArrowRight size={16} aria-hidden /></Link>
        </div>
        <nav className="dd-categories" aria-label={t("shopByCategory")}>
          {CATEGORY_TILES.map((c) => (
            <Link key={c.key} href={"/inventory?category=" + c.key}>
              <Image alt="" width={172} height={172} unoptimized src={c.img} />
              {c.key === "Computers" ? "Laptops" : c.key === "Wearables" ? (es ? "Relojes" : "Watches") : c.key === "VR" ? (es ? "VR y gafas" : "VR & Glasses") : cat(c.key)}
            </Link>
          ))}
        </nav>
      </section>

      {/* Live inventory */}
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
            {recent.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </section>
      )}

      <BuyingNow />

      {/* How it works */}
      <section className="mt-8" aria-label={L("How it works", "Cómo funciona")}>
        <div className="dd-section-title">
          <h2>{L("How it works", "Cómo funciona")}</h2>
        </div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            [
              L("1 · Check the price", "1 · Revisa el precio"),
              L("Get an instant estimate to sell, or browse firm prices to buy.", "Obtén una estimación instantánea para vender, o mira precios firmes para comprar."),
            ],
            [
              L("2 · Meet in Austin", "2 · Encuentro en Austin"),
              L("Message or call to arrange a staffed public meetup. Exact spot is shared once arranged.", "Escribe o llama para acordar un lugar público con personal. El punto exacto se comparte al acordarlo."),
            ],
            [
              L("3 · Test, then cash", "3 · Prueba y efectivo"),
              L("Inspect and test together. Cash changes hands only when both sides are happy.", "Inspeccionen y prueben juntos. El efectivo cambia de manos solo si ambos están conformes."),
            ],
          ].map(([h, b]) => (
            <li key={h} className="card p-5">
              <h3 className="font-bold">{h}</h3>
              <p className="muted mt-1.5 text-sm leading-6">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Request a device */}
      <section className="dd-wanted">
        <div>
          <h2>{L("Looking for a specific device?", "¿Buscas otro modelo?")}</h2>
          <p className="muted">{L("Tell us the model and your budget. We’ll contact you if we find a match.", "Dinos el modelo y tu presupuesto. Te avisaremos si lo encontramos.")}</p>
        </div>
        <Link href="/request-device" className="btn">
          {L("Request a device", "Solicitar equipo")} <ArrowRight size={16} aria-hidden />
        </Link>
      </section>

      {/* Contact */}
      <section className="card p-5 sm:p-6" aria-label={L("Contact DigitalDen", "Contacta a DigitalDen")}>
        <h2>{L("Talk to DigitalDen", "Habla con DigitalDen")}</h2>
        <p className="muted mt-1.5 text-sm leading-6">
          {L("Fastest reply: call or text. You can also message us on Facebook or Instagram, or send an email.", "Respuesta más rápida: llamada o mensaje de texto. También puedes escribirnos por Facebook o Instagram, o por correo.")}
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
            {L("Confirm the price, availability and pickup time before you travel. Test the device before paying cash.", "Confirma la disponibilidad, el precio y la hora antes de salir. Prueba el equipo antes de pagar en efectivo.")}
          </p>
          <p className="faint mt-3 text-sm">
            {L("Category images are illustrative. Listings show the actual items.", "Las imágenes de las categorías son ilustrativas. Cada anuncio muestra el artículo real.")}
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
