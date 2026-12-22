"use client";
import Link from "next/link";
import Image from "next/image";
import { MapPin, ClipboardCheck, Eye, ArrowRight, BadgePercent, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { DeviceRequestForm } from "@/components/DeviceRequestForm";
import { useLang } from "@/components/Language";
import { CATEGORY_TILES, HERO_IMG } from "@/lib/categoryPhotos";
import type { Product } from "@/lib/types";
import { SERVICE_AREA_LIST } from "@/lib/brand";

function Head({ title, href }:{title:string;href?:string}) {
  const { t } = useLang();
  return (<div className="flex items-end justify-between gap-4">
    <h2 className="text-[24px] font-extrabold tracking-tight md:text-[32px]">{title}</h2>
    {href && <Link href={href} className="flex shrink-0 items-center gap-1 py-2 font-semibold text-[var(--brand)]">
      {t("viewAll")} <ArrowRight size={16}/></Link>}
  </div>);
}
/** Premium marketplace homepage. Hero/category photography is illustrative
 *  marketing imagery (docs/IMAGE_CREDITS.md), never inventory.
 *  Featured/Recently Added render ONLY with real published products. */
export function HomeSections({ products }:{products:Product[]}) {
  const { t, cat, lang } = useLang();
  const featured = products.filter(p=>p.featured
    || (p.price!=null && p.compareAtPrice!=null && p.compareAtPrice>p.price)).slice(0,5);
  const recent = products.slice(0,8);
  const promises = [
    { Icon:MapPin, title:t("localPickup"), body:t("localPickupBody") },
    { Icon:ClipboardCheck, title:t("tested"), body:t("testedBody") },
    { Icon:Eye, title:t("transparent"), body:t("transparentBody") },
  ];
  const faqs = [1,2,3,4,5].map(n=>({
    q:t(`faq${n}q` as "faq1q"), a:t(`faq${n}a` as "faq1a") }));
  return (<>
    <section className="relative overflow-hidden border-b border-slate-200 text-slate-950"
      style={{background:"#ffffff"}}>
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] min-[600px]:block md:w-[62%]" aria-hidden="true">
        <Image src={HERO_IMG} alt="" priority width={1600} height={1000}
          sizes="(max-width:767px) 58vw, 62vw" className="h-full w-full object-contain object-right"/>
        <span className="absolute inset-0" style={{background:"linear-gradient(90deg,#ffffff 0%,rgba(255,255,255,.45) 14%,transparent 34%),linear-gradient(0deg,rgba(11,15,22,.65),transparent 22%,transparent 82%,rgba(11,15,22,.45))"}}/>
      </div>
      <div className="container relative grid items-center gap-5 py-7 min-[600px]:min-h-[320px] min-[600px]:grid-cols-[1fr_1.05fr] min-[600px]:py-9 md:min-h-[296px] md:grid-cols-[1fr_1.15fr]">
        <div className="relative z-10">
          <p className="text-[12px] font-bold uppercase tracking-[.14em] text-emerald-700">DigitalDen</p>
          <h1 className="mt-2 text-[36px] font-extrabold leading-[1.02] tracking-[-.03em] min-[600px]:text-[40px] md:text-[46px]">{t("heroTitle")}</h1>
          <p className="mt-2.5 max-w-md text-[15px] leading-6 text-slate-600">{t("heroSub")}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/inventory" className="btn" style={{minHeight:50,paddingInline:24,fontSize:16,background:"#2563eb"}}>
              {t("buyTech")} <ArrowRight size={18}/></Link>
            <Link href="/sell" className="btn-ghost" style={{minHeight:50,paddingInline:24,fontSize:16,
              background:"#fff",color:"#0f172a",borderColor:"#cbd5e1"}}>{t("sellTech")}</Link>
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-[13.5px] font-medium text-slate-600">
            <MapPin size={15} className="shrink-0 text-emerald-700"/>{t("heroService")}</p>
        </div>
        <div className="relative overflow-hidden rounded-[16px] bg-[#0b1220] md:hidden">
          <Image src={HERO_IMG} alt="" priority width={1600} height={1000}
            sizes="100vw" className="aspect-[16/10] w-full object-contain"/>
        </div>
        <span className="absolute bottom-2.5 right-2.5 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white">
          {t("illustrative")}</span>
      </div>
    </section><section className="container pt-4 md:pt-6"><form action="/inventory" className="flex gap-2"><input name="search" type="search" placeholder="Search phones, gaming, laptops…" aria-label="Search inventory" className="input min-w-0 flex-1"/><button className="btn shrink-0">Search</button></form><nav aria-label="Categories" className="mt-3 flex gap-2 overflow-x-auto pb-1">{CATEGORY_TILES.map(c=><Link key={c.key} href={"/inventory?category="+c.key} className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold shadow-sm">{cat(c.labelKey)}</Link>)}</nav></section>

    {featured.length>0 && (
      <section className="container pt-5 md:pt-8">
        <div className="flex items-center gap-2.5">
          <BadgePercent size={24} className="text-[var(--brand)]"/>
          <Head title={t("featuredDeals")} href="/inventory"/></div>
        <div className="mt-4 grid gap-4 grid-cols-2 min-[600px]:grid-cols-3 min-[600px]:gap-3 lg:grid-cols-5">
          {featured.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
      </section>)}

    {recent.length>0 && (
      <section className="container pt-5 md:pt-8">
        <div className="flex items-center gap-2.5">
          <Sparkles size={24} className="text-[var(--brand)]"/>
          <Head title={t("recentlyAdded")} href="/inventory"/></div>
        <div className="mt-4 grid gap-4 grid-cols-2 min-[600px]:grid-cols-3 min-[600px]:gap-3 lg:grid-cols-5">
          {recent.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
      </section>)}
<section className="container pt-5 md:pt-8">
      <Head title={t("shopByCategory")}/>
      <div className="mt-4 grid grid-cols-2 gap-3.5 min-[600px]:grid-cols-3 lg:grid-cols-4">
        {CATEGORY_TILES.map(c=>(
          <Link key={c.key} href={`/inventory?category=${c.key}`}
            className="group relative overflow-hidden rounded-[14px] bg-[#0d1219] shadow-[var(--shadow)]">
            <Image src={c.img} alt={lang==="es"?c.altEs:c.alt} loading="lazy" width={900} height={675}
              sizes="(max-width:1024px) 50vw, 25vw"
              style={{filter:(c.key==="Computers"||c.key==="Cameras")?"brightness(1.15) contrast(1.08) saturate(1.05)":"brightness(1.08) contrast(1.06) saturate(1.04)"}}
              className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.04] lg:aspect-[16/10]"/>
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-3.5 pt-10">
              <span className="flex items-center justify-between gap-2 text-[15px] font-semibold tracking-tight text-white">
                {cat(c.labelKey)} <ArrowRight size={16} className="shrink-0 text-amber-400"/></span>
            </span>
          </Link>))}
      </div>
      <p className="faint mt-2.5 text-[12px]">{t("illustrative")} — {t("heroSub")}</p>
    </section>

    <section className="container pt-5 md:pt-8" aria-labelledby="before-you-go"><div className="card p-5 md:p-6"><h2 id="before-you-go" className="text-[24px] font-extrabold tracking-tight md:text-[32px]">{lang==="es"?"Antes de venir: confirma y evita un viaje en vano":"Before you go: confirm first, skip the wasted trip"}</h2><ol className="mt-3 grid gap-3 text-sm md:grid-cols-3"><li><strong>1.</strong> {lang==="es"?"Envía la consulta o solicitud del dispositivo que quieres.":"Send an inquiry or device request for the item you want."}</li><li><strong>2.</strong> {lang==="es"?"Espera nuestra confirmación de disponibilidad, precio y horario de recogida.":"Wait for our confirmation of availability, price, and pickup window."}</li><li><strong>3.</strong> {lang==="es"?"Ven solo después de confirmar; inspecciona y prueba antes de pagar.":"Come only after we confirm; inspect and test before you pay."}</li></ol><p className="mt-3 text-sm text-slate-600">{lang==="es"?"La disponibilidad cambia rápido: un artículo publicado no garantiza que siga disponible al llegar.":"Availability changes fast: a listed item is not guaranteed to still be available when you arrive."}</p></div></section>
      <section className="container"><DeviceRequestForm/></section>
    <section className="container pb-12 pt-10">
      <div className="overflow-hidden rounded-[20px] bg-[#101828] p-7 text-white md:p-10">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-[26px] font-bold tracking-tight md:text-3xl">{t("sellTitle")}</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-slate-300">{t("sellBody")}</p>
          </div>
          <Link href="/sell" className="btn shrink-0"
            style={{background:"#f59e0b",color:"#101828",minHeight:52,paddingInline:26}}>{t("sellTech")}</Link>
        </div>
      </div>

      <h2 className="mt-10 text-[24px] font-extrabold tracking-tight md:text-[32px]">{t("whyShop")}</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {promises.map(({Icon,title,body})=>(
          <div key={title} className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon size={20} strokeWidth={2}/></span>
            <h3 className="mt-3.5 font-semibold tracking-tight">{title}</h3>
            <p className="muted mt-1 text-[14.5px] leading-6">{body}</p>
          </div>))}
      </div>

      <div className="card mt-3 p-6 md:p-7">
        <p className="eyebrow">{t("serviceArea")}</p>
        <h3 className="mt-1.5 text-xl font-semibold tracking-tight">{t("serving")}</h3>
        <p className="muted mt-2 max-w-3xl leading-7">
          {SERVICE_AREA_LIST} — within a 60-mile radius of Austin. {t("pickupNote")}</p>
      </div>

      <h2 className="mt-10 text-[24px] font-extrabold tracking-tight md:text-[32px]">{t("faq")}</h2>
      <div className="card mt-4 divide-y divide-[var(--line)]">
        {faqs.map(({q,a})=>(
          <details key={q} className="group">
            <summary className="cursor-pointer list-none px-5 py-4 font-semibold tracking-tight [&::-webkit-details-marker]:hidden">{q}</summary>
            <p className="muted px-5 pb-5 text-[15px] leading-6">{a}</p>
          </details>))}
      </div>
    </section>
  </>);
}
