"use client";
import { DeviceRequestForm } from "./DeviceRequestForm";
import Link from "next/link";
import { Search, PackageSearch } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useLang } from "@/components/Language";
import { CATEGORIES, type Product } from "@/lib/types";
const ALIASES: Record<string,string[]> = {
  Computers:["Computers","Laptops"], Accessories:["Audio","Wearables","Accessories"],
  Cameras:["Cameras","Drones"], Wearables:["Wearables"], Audio:["Audio","Accessories"],
  VR:["VR"], Tablets:["Tablets"] };
export function InventorySections({ unavailable, products, category, search, sort, maxPrice }:
  {unavailable?:boolean; products:Product[]; category:string; search:string; sort:string; maxPrice?:string}) {
  const { t, cat,lang } = useLang();
  if(unavailable)return <div className="container py-10" role="status">
    <h1 className="text-2xl font-bold">{lang==="es"?"No se pudo cargar el inventario":"Inventory could not load"}</h1>
    <button type="button" className="btn mt-4" onClick={()=>window.location.reload()}>{lang==="es"?"Reintentar":"Try again"}</button>
  </div>;
  const wanted = ALIASES[category] ?? (category ? [category] : []);
  let list = products.filter(p =>
    (!wanted.length || wanted.includes(p.category)) &&
    (!search || `${p.title} ${p.brand} ${p.category} ${p.summary}`.toLowerCase()
      .includes(search.toLowerCase())) &&
    (!maxPrice || (p.price!=null && p.price<=Number(maxPrice))));
  if (sort==="price-asc") list=[...list].sort((a,b)=>(a.price??1e9)-(b.price??1e9));
  if (sort==="price-desc") list=[...list].sort((a,b)=>(b.price??-1)-(a.price??-1));
  const chips = ["","Phones","Gaming","Computers","Cameras","Tablets","Wearables","Audio","VR"];
  return (
    <div className="container py-5 md:py-8">
      <p className="eyebrow">{t("buyEyebrow")}</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">{t("availableNow")}</h1>
      <p className="muted mt-3 max-w-2xl text-lg leading-8">{t("inventoryIntro")}</p>
      {(!category||category==="Phones")&&<Link className="btn-soft mt-3" href="/pricing/iphones">{lang==="es"?"Precios de iPhone":"iPhone pricing"} →</Link>}
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {chips.map(c=>(
          <Link key={c||"all"} href={"/inventory?"+new URLSearchParams({search,category:c||"",maxPrice:maxPrice||"",sort})}
            aria-current={category===c?"page":undefined}
            className={`chip shrink-0 !px-4 !py-2 !text-sm transition hover:bg-[var(--surface-3)] ${
              category===c?"!bg-[var(--text)] !text-[var(--surface)]":""}`}>
            {c?cat(c):t("all")}</Link>))}
      </div>
      {category==="Phones"&&<Link href="/request-device?category=Phones&search=Foldable" className="mt-3 flex items-center gap-3 font-semibold">
        <img src="/images/marketing/category-foldables.webp" width="74" height="54" alt="" className="rounded-xl" />
        {t("requestDevice")} · Foldables →
      </Link>}
      <form method="get" className="mt-4 grid grid-cols-2 gap-2.5 [&>label:first-child]:col-span-2 xl:[&>label:first-child]:col-span-1 xl:grid-cols-[1fr_auto_auto_auto_auto]">
        <label className="relative block">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]"/>
          <input name="search" defaultValue={search} placeholder={t("searchPlaceholder")}
            className="input !pl-11" aria-label={t("search")}/></label>
        <select name="category" defaultValue={category} className="input sm:w-auto" aria-label={t("shopByCategory")}>
          <option value="">{t("allCategories")}</option>
          {[...CATEGORIES,"Accessories"].map(c=><option key={c} value={c}>{cat(c)}</option>)}
        </select>
        <select name="sort" defaultValue={sort} className="input sm:w-auto" aria-label="Sort">
          <option value="">{t("newest")}</option>
          <option value="price-asc">{t("priceLow")}</option>
          <option value="price-desc">{t("priceHigh")}</option>
        </select>
        <select name="maxPrice" defaultValue={maxPrice??""} className="input sm:w-auto" aria-label={t("anyPrice")}>
          <option value="">{t("anyPrice")}</option>
          {[100,250,500,750,1000].map(v=><option key={v} value={v}>{t("under")} ${v}</option>)}
        </select>
        <button className="btn" type="submit">{t("search")}</button>
      </form>
      <p className="faint mt-5 text-sm font-medium">
        {list.length} {list.length===1?t("item"):t("items")}{category?` · ${cat(category)}`:""}</p>
      {list.length
        ? <div className="dd-products mt-4">
            {list.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
        : <div className="card mt-4 grid justify-items-center gap-3 px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--text-3)]">
              <PackageSearch size={26} strokeWidth={1.7}/></span>
            <h2 className="text-xl font-semibold tracking-tight">
              {products.length?t("noMatch"):t("freshTitle")}</h2>
            <p className="muted max-w-md">{products.length?t("noMatchBody"):t("freshBody")}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link href={"/request-device?"+new URLSearchParams({search,category,maxPrice:maxPrice||""})} className="btn">{t("requestDevice")}</Link><Link href="/sell" className="btn">{t("sellTech")}</Link>
            </div></div>}
      {list.length>0 && <DeviceRequestForm key={JSON.stringify([search,category,maxPrice])} search={search} category={category} maxPrice={maxPrice}/>}
    </div>);
}
