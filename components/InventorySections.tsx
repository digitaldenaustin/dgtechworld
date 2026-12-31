"use client";
import { DeviceRequestForm } from "./DeviceRequestForm";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useLang } from "@/components/Language";
import { CATEGORIES, type Product } from "@/lib/types";
const ALIASES: Record<string,string[]> = {
  Computers:["Computers","Laptops"], Accessories:["Audio","Wearables","Accessories"],
  Cameras:["Cameras","Drones"], Wearables:["Wearables"], Audio:["Audio","Accessories"],
  VR:["VR"], Tablets:["Tablets"] };
export function InventorySections({ unavailable, products, category, search, sort, maxPrice }:
  {unavailable?:boolean; products:Product[]; category:string; search:string; sort:string; maxPrice?:string}) {
  const { t, cat,lang } = useLang(), router = useRouter();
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
  // Only kinds that are in stock, plus the one being looked at.
  const has = (k:string) => products.some(p=>(ALIASES[k]??[k]).includes(p.category));
  const order = ["Phones","Gaming","Computers","Tablets","Cameras","Wearables","Audio","VR","Drones","Other"];
  const chips = ["",...order.filter(k=>has(k)||k===category)];
  const url = (x:Record<string,string>) => { const q=new URLSearchParams(Object.entries({search,category,sort,...x}).filter(([,v])=>v)).toString(); return "/inventory"+(q?"?"+q:""); };
  return (
    <div className="container py-5 md:py-8">
      <h1 className="text-[32px] font-bold leading-tight tracking-tight md:text-5xl">{search?(lang==="es"?`Resultados de “${search}”`:`Results for “${search}”`):t("availableNow")}</h1>
      <p className="muted mt-2 max-w-2xl text-[18px]">{lang==="es"?"Fotos del artículo real. Lo pruebas antes de pagar.":"Photos of the real item. You test it before you pay."}</p>
      {chips.length>2 && <nav aria-label={t("shopByCategory")} className="mt-4 flex flex-wrap gap-2.5">
        {chips.map(c=>(
          <Link key={c||"all"} href={url({category:c})} aria-current={category===c?"page":undefined}
            className={`inline-flex min-h-12 items-center rounded-full border-2 px-5 text-[17px] font-semibold ${
              category===c?"border-[var(--text)] bg-[var(--text)] text-[var(--surface)]":"border-[#d0d5dd] bg-white"}`}>
            {c?cat(c):t("all")}</Link>))}
      </nav>}
      <div className="mt-4 flex min-h-11 flex-wrap items-center gap-x-5 gap-y-1">
        <p className="muted text-[17px]">{list.length} {list.length===1?t("item"):t("items")}{category?` · ${cat(category)}`:""}</p>
        {(search||category||maxPrice)&&<Link href="/inventory" className="inline-flex min-h-11 items-center text-[17px] font-semibold text-[var(--brand)]">{lang==="es"?"Ver todo":"Show everything"}</Link>}
        {list.length>4&&<label className="ml-auto flex items-center gap-2 text-[17px]">{lang==="es"?"Ordenar":"Sort"}
          <select value={sort} onChange={e=>router.push(url({sort:e.target.value}))} className="input !w-auto">
            <option value="">{t("newest")}</option><option value="price-asc">{t("priceLow")}</option><option value="price-desc">{t("priceHigh")}</option>
          </select></label>}
      </div>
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
