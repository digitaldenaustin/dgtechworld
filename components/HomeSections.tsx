"use client";
import Link from "next/link";
import { MapPin, ClipboardCheck, Eye, ArrowRight, PackageSearch, BadgePercent, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { CategoryArt } from "@/components/CategoryArt";
import { useLang } from "@/components/Language";
import type { Product } from "@/lib/types";
import { SERVICE_AREA_LIST } from "@/lib/brand";

const CATS = ["Phones","Gaming","Computers","Cameras","Accessories"];
function SectionHead({ title, href }:{title:string;href?:string}) {
  const { t } = useLang();
  return (<div className="flex items-end justify-between gap-4">
    <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
    {href && <Link href={href} className="flex shrink-0 items-center gap-1 font-semibold text-[var(--brand)]">
      {t("viewAll")} <ArrowRight size={16}/></Link>}
  </div>);
}
function Empty({ title, body }:{title:string;body:string}) {
  const { t } = useLang();
  return (<div className="card mt-5 grid justify-items-center gap-3 px-6 py-12 text-center">
    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--text-3)]">
      <PackageSearch size={26} strokeWidth={1.7}/></span>
    <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
    <p className="muted max-w-md">{body}</p>
    <div className="mt-2 flex flex-wrap justify-center gap-3">
      <Link href="/sell" className="btn">{t("sellTech")}</Link>
      <a href="mailto:digitaldenaustin@gmail.com?subject=Looking%20for%20a%20device"
        className="btn-ghost">{t("askDevice")}</a>
    </div></div>);
}
/** Product-focused homepage. Only real published products render as
 *  products; category tiles are labeled illustrations, and empty
 *  sections say so honestly instead of showing fabricated deals. */
export function HomeSections({ products }:{products:Product[]}) {
  const { t, cat } = useLang();
  const featured = products.filter(p=>p.featured
    || (p.price!=null && p.compareAtPrice!=null && p.compareAtPrice>p.price)).slice(0,4);
  const recent = products.slice(0,8);
  const promises = [
    { Icon:MapPin, title:t("localPickup"), body:t("localPickupBody") },
    { Icon:ClipboardCheck, title:t("tested"), body:t("testedBody") },
    { Icon:Eye, title:t("transparent"), body:t("transparentBody") },
  ];
  return (<>
    <section className="border-b border-[var(--line)] bg-[var(--surface)]">
      <div className="container grid items-center gap-8 py-10 md:grid-cols-[1.05fr_.95fr] md:py-14">
        <div>
          <p className="eyebrow">Digital Den Austin</p>
          <h1 className="mt-3 text-[38px] font-bold leading-[1.05] tracking-[-.03em] md:text-[56px]">
            {t("heroTitle")}</h1>
          <p className="muted mt-4 max-w-xl text-lg leading-8">{t("heroSub")}</p>
          <p className="mt-3 flex items-center gap-2 font-medium text-[var(--text-2)]">
            <MapPin size={18} className="shrink-0 text-[var(--brand)]"/>{t("heroService")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/inventory" className="btn" style={{minHeight:52,paddingInline:26,fontSize:16}}>
              {t("buyTech")} <ArrowRight size={18}/></Link>
            <Link href="/sell" className="btn-ghost" style={{minHeight:52,paddingInline:26,fontSize:16}}>
              {t("sellTech")}</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3" aria-hidden="true">
          <CategoryArt category="Phones" className="h-full w-full rounded-[18px] object-cover"/>
          <div className="grid gap-3">
            <CategoryArt category="Gaming" className="w-full rounded-[18px]"/>
            <CategoryArt category="Cameras" className="w-full rounded-[18px]"/>
          </div>
        </div>
      </div>
    </section>

    <section className="container pt-12">
      <SectionHead title={t("shopByCategory")}/>
      <div className="no-scrollbar -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-5 md:px-0">
        {CATS.map(c=>(
          <Link key={c} href={`/inventory?category=${c}`}
            className="card group min-w-[168px] overflow-hidden transition hover:shadow-[var(--shadow-lg)] md:min-w-0">
            <CategoryArt category={c} className="aspect-[8/5] w-full transition duration-300 group-hover:scale-[1.03]"/>
            <span className="flex items-center justify-between p-4 font-semibold tracking-tight">
              {cat(c)} <ArrowRight size={16} className="text-[var(--brand)]"/></span>
          </Link>))}
      </div>
    </section>

    <section className="container pt-12">
      <div className="flex items-center gap-2.5">
        <BadgePercent size={24} className="text-[var(--brand)]"/>
        <SectionHead title={t("featuredDeals")} href={featured.length?"/inventory":undefined}/>
      </div>
      {featured.length
        ? <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
        : <Empty title={t("freshTitle")} body={t("featuredEmpty")}/>}
    </section>

    <section className="container pt-12">
      <div className="flex items-center gap-2.5">
        <Sparkles size={24} className="text-[var(--brand)]"/>
        <SectionHead title={t("recentlyAdded")} href={recent.length?"/inventory":undefined}/>
      </div>
      {recent.length
        ? <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
        : <Empty title={t("freshTitle")} body={t("freshBody")}/>}
    </section>

    <section className="container pb-14 pt-12">
      <div className="grid gap-4 md:grid-cols-3">
        {promises.map(({Icon,title,body})=>(
          <div key={title} className="card p-6">
            <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon size={20} strokeWidth={2}/></span>
            <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
            <p className="muted mt-1.5 text-[15px] leading-6">{body}</p>
          </div>))}
      </div>
      <div className="card mt-4 p-6 md:p-8">
        <p className="eyebrow">{t("serviceArea")}</p>
        <h3 className="mt-1.5 text-xl font-semibold tracking-tight">{t("serving")}</h3>
        <p className="muted mt-2 max-w-3xl leading-7">
          {SERVICE_AREA_LIST} — within a 60-mile radius of Austin. {t("pickupNote")}</p>
      </div>
      <div className="mt-4 overflow-hidden rounded-[20px] p-8 text-white md:p-12"
        style={{background:"linear-gradient(135deg,#101828,#1e3a8a)"}}>
        <div className="grid items-center gap-7 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{t("sellTitle")}</h2>
            <p className="mt-2.5 max-w-xl text-[15px] leading-6 text-slate-300">{t("sellBody")}</p>
          </div>
          <Link href="/sell" className="btn shrink-0"
            style={{background:"#fff",color:"#101828",minHeight:52,paddingInline:26}}>
            {t("sellTech")}</Link>
        </div>
      </div>
    </section>
  </>);
}
