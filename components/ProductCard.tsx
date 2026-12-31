"use client";
import Image from "next/image";
import Link from "next/link";
import { BatteryMedium, HardDrive, Signal, PackageCheck, ImageOff } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { shouldUnoptimizeImage } from "@/lib/supabase/images";
import type { Product } from "@/lib/types";
import { ShareButton } from "@/components/ShareButton";
import { useLang } from "@/components/Language";
import { toSpanish } from "@/lib/itemWords";
export function ProductCard({ product }: { product: Product }) {
  const { t, cat, lang } = useLang();
  const say = (s: string) => (lang === "es" ? toSpanish(s) ?? s : s);
  const pending = product.status === "pending";
  const facts = [
    product.batteryHealth && { Icon:BatteryMedium, text:`${t("battery")} ${product.batteryHealth}` },
    product.storage && { Icon:HardDrive, text:product.storage },
    product.carrierLock && { Icon:Signal, text:say(product.carrierLock) },
    (product.included?.length || product.accessories) &&
      { Icon:PackageCheck, text:`${t("included")}: ${product.included?.length ? product.included.slice(0,3).map(say).join(", ") : say(product.accessories!)}` },
  ].filter(Boolean) as {Icon:typeof BatteryMedium;text:string}[];
  const deal = product.price!=null && product.compareAtPrice!=null
    && product.compareAtPrice > product.price;
  return (
    <article className="card group flex min-w-0 h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lg)]">
      <Link href={`/products/${product.slug}`} className="relative block overflow-hidden bg-[var(--surface-2)]">
        {product.images[0]
          ? <Image src={product.images[0]} alt={product.title} width={900} height={675} unoptimized={shouldUnoptimizeImage(product.images[0])}
              className="aspect-[4/3] h-auto w-full object-contain transition duration-500 group-hover:scale-[1.04]" />
          : <div className="faint grid aspect-[4/3] place-items-center">
              <span className="grid justify-items-center gap-2 text-sm font-medium">
                <ImageOff size={26} strokeWidth={1.6} />{t("photoSoon")}</span></div>}
        <span className={`chip absolute left-3 top-3 ${pending ? "chip-warning" : "chip-success"}`}
          style={{ background: "color-mix(in srgb, var(--surface) 90%, transparent)" }}>
          {pending ? t("salePending") : t("available")}</span>
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-4 [overflow-wrap:anywhere]">
        <div className="text-[15px] font-medium text-[var(--text-2)]">
          {cat(product.category)} · {say(product.condition)}</div>
        <Link href={`/products/${product.slug}`}>
          <h3 className="flex min-h-11 items-center py-2 text-[17px] sm:text-[19px] font-bold leading-snug tracking-tight">{product.title}</h3></Link>
        {facts.length>0 && <ul className="mt-2.5 grid gap-1 text-[15px] font-medium text-[var(--text-2)]">
          {facts.slice(0,2).map(({Icon,text})=>(
            <li key={text} className="flex items-center gap-1.5">
              <Icon size={14} className="shrink-0 text-[var(--brand)]"/>
              <span className="leading-snug">{text}</span></li>))}
        </ul>}
        <div className="mt-auto flex items-end justify-between gap-1 pt-3">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[23px] sm:text-[27px] font-extrabold leading-none tracking-tight">
              {product.price==null ? t("contactForPrice") : formatPrice(product.price)}</span>
            {deal && <span className="faint text-sm font-semibold line-through">
              {formatPrice(product.compareAtPrice!)}</span>}
          </span>
          <ShareButton compact path={`/products/${product.slug}`} title={product.title}/>
        </div>
        <div className="mt-3 grid gap-2 [&_a]:min-h-11">
          <Link href={`/products/${product.slug}`} className="btn">{t("viewDetails")}</Link>
        </div>
      </div>
    </article>);
}
