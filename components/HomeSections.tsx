"use client";
import {BuyingNow} from "./Buyback";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Plus, Search } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { useLang } from "./Language";
import { CATEGORY_TILES, HERO_IMG } from "@/lib/categoryPhotos";
import type { Product } from "@/lib/types";

export function HomeSections({ products, unavailable }: { products: Product[]; unavailable?:boolean }) {
  const { t, cat, lang } = useLang();
  const es = lang === "es";
  const recent = products.filter(p => p.status === "available").slice(0,8);
  const title = t("heroTitle").split(". ");
  return <div className="container dd-market">
    <form action="/inventory" className="dd-find">
      <Search size={19} aria-hidden/>
      <input type="search" name="search" aria-label={t("search")} placeholder={t("searchPlaceholder")}/>
      <button>{t("search")}</button>
    </form>
    <section className="dd-hero">
      <div className="dd-copy">
        <p><MapPin size={15}/>{es ? "Austin y alrededores · 60 millas" : "Austin & nearby · 60-mile radius"}</p>
        <h1>{title[0]}.<br/><span>{title[1]}</span></h1>
        <div className="dd-actions">
          <Link href="/inventory">{es ? "Comprar" : "Buy Electronics"} <ArrowRight size={16}/></Link>
          <Link href="/sell">{es ? "Vender por efectivo" : "Sell for Cash"}</Link>
        </div>
      </div>
      <Image src={HERO_IMG} alt={t("illustrative")} width={1440} height={810} priority unoptimized/>
    </section>
    <section aria-label={t("shopByCategory")}>
      <div className="dd-section-title">
        <h2>{t("shopByCategory")}</h2>
        <Link href="/inventory">{t("viewAll")} <ArrowRight size={16}/></Link>
      </div>
      <nav className="dd-categories" aria-label={t("shopByCategory")}>
        {CATEGORY_TILES.map(c=><Link key={c.key} href={"/inventory?category="+c.key}>
          <Image alt="" width={172} height={172} unoptimized src={c.img}/>
          {c.key==="Computers" ? "Laptops" : c.key==="Wearables" ? (es?"Relojes":"Watches") : c.key==="VR" ? (es?"VR y gafas":"VR & Glasses") : cat(c.key)}
        </Link>)}
      </nav>
    </section>
    {unavailable && <p role="status" className="rounded-2xl bg-amber-50 p-4 text-amber-950">{es?"No se pudo cargar el inventario.":"Inventory could not load."} <a className="underline" href="/inventory">{es?"Reintentar":"Try again"}</a></p>}
    {recent.length>0 && <section>
      <div className="dd-section-title">
        <h2>{t("recentlyAdded")}</h2>
        <Link href="/inventory">{t("shopInventory")} <ArrowRight size={16}/></Link>
      </div>
      <div className="dd-products">{recent.map(product=><ProductCard key={product.slug} product={product}/>)}</div>
    </section>}
    <BuyingNow />
    <section className="dd-wanted">
      <div><h2>{es?"¿Buscas otro modelo?":"Looking for a specific device?"}</h2>
        <p className="muted">{es?"Dinos el modelo y tu presupuesto. Te avisaremos si lo encontramos.":"Tell us the model and your budget. We’ll contact you if we find a match."}</p></div>
      <Link href="/request-device" className="btn">{es?"Solicitar equipo":"Request a device"} <ArrowRight size={16}/></Link>
    </section>
    <section className="dd-info">
      <div>
        <h2>{es?"Recogida local":"Local pickup"}</h2>
        <p className="muted mt-3">{t("heroService")} {es?"Confirma la disponibilidad, el precio y la hora antes de salir. Prueba el equipo antes de pagar en efectivo.":"Confirm the price, availability and pickup time before you travel. Test the device before paying cash."}</p>
        <p className="faint mt-3 text-sm">{es?"Las imágenes de las categorías son ilustrativas. Cada anuncio muestra el artículo real.":"Category images are illustrative. Listings show the actual items."}</p>
      </div>
      <div><h2>{t("faq")}</h2>
        {[1,2,3,4,5].map(n=><details key={n} className="group border-b border-slate-200">
          <summary className="flex cursor-pointer items-center justify-between gap-2 py-4 font-semibold">{t(`faq${n}q` as "faq1q")}<Plus size={17} className="shrink-0 group-open:rotate-45"/></summary>
          <p className="muted pb-4">{t(`faq${n}a` as "faq1a")}</p>
        </details>)}
      </div>
    </section>
  </div>;
}
