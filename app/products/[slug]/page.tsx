import { cache } from "react";
import { ListingFallback } from "@/components/ListingFallback";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatPrice, getPublicProducts } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { ChevronLeft, Check, MapPin, BatteryMedium, HardDrive, Signal, PackageCheck, Banknote, Eye } from "lucide-react";
import { T } from "@/components/Language";
import { ShareButton } from "@/components/ShareButton";
import { InquiryForm, ProductActions } from "@/components/InquiryForm";
import { StorefrontShell } from "@/components/StorefrontShell";
import { SERVICE_AREAS, CONTACT } from "@/lib/brand";
import { ProductGallery } from "@/components/ProductGallery";
export const dynamic = "force-dynamic";
// Share one catalog and signed gallery set within this request only.
const readCatalog = cache(getPublicProducts);

export async function generateMetadata({ params }:{params:Promise<{slug:string}>}): Promise<Metadata> {
  const { slug } = await params
  const { products, unavailable } = await readCatalog();
  if (unavailable) return { title: "Inventory unavailable", robots: {index:false} };
  const p = products.find(item => item.slug === slug);
  if (!p) return { title: "Product not found" };
  const url = `https://dgtechworld.com/products/${p.slug}`;
  return { title: `${p.title} — ${formatPrice(p.price)}`,
    description: `${p.summary} Serving Austin and surrounding communities within 60 miles, including Round Rock, Leander, San Marcos and Killeen. Austin-area pickup; inspect and test before paying.`,
    alternates: { canonical: url },
    openGraph: { title: `${p.title} — ${formatPrice(p.price)}`, description: p.summary, url, type: "website", siteName: "DigitalDen",
      images: p.images[0] ? [{ url: `https://dgtechworld.com/og/product/${p.slug}`, alt: p.title }] : [{ url: "https://dgtechworld.com/images/marketing/hero.webp", alt: "DigitalDen" }] },
    twitter: { card: "summary_large_image", title: `${p.title} — ${formatPrice(p.price)}`, description: p.summary,
      images: p.images[0] ? [`https://dgtechworld.com/og/product/${p.slug}`] : ["/images/marketing/hero.webp"] } };
}
async function ProductContent({ params }:{params:Promise<{slug:string}>}) {
  const { slug } = await params;
  const { products, unavailable } = await readCatalog();
  if (unavailable) return <ListingFallback offline />;
  const product = products.find(item => item.slug === slug);
  if (!product) notFound();

  const others = products.filter(p=>p.slug!==slug && p.status==="available");
  const related = [...others.filter(p=>p.category===product.category),...others.filter(p=>p.category!==product.category)].slice(0,4);
  const jsonLd = { "@context":"https://schema.org", "@type":"Product",
    name: product.title, description: product.summary, brand: {"@type":"Brand",name:product.brand},
    image: product.images, sku: product.slug,
    offers: { "@type":"Offer", priceCurrency:"USD",
      ...(product.price!=null?{price:product.price}:{}),
      availability: product.status==="available"
        ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
      url:`https://dgtechworld.com/products/${product.slug}`,
      seller: { "@type":"Organization", name:"DigitalDen", telephone:CONTACT.phoneE164, email:CONTACT.email,
        url:"https://dgtechworld.com",
        areaServed: SERVICE_AREAS.map(name => ({ "@type":"City", name })) } } };
  const unlocked = /no sim restrictions/i.test(product.carrierLock ?? "");
  const specs = Object.entries(product.specs ?? {});
  return (
    <div className="container pb-40 pt-8 md:py-12">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />
      <Link href="/inventory" className="inline-flex items-center gap-1 font-semibold text-[var(--brand)]">
        <ChevronLeft size={18} /><T k="allInventory"/></Link>
      <div className="mt-5 grid grid-cols-1 [&>*]:min-w-0 [overflow-wrap:anywhere] gap-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-12">
        <ProductGallery images={product.images} title={product.title} />
        <aside><div className="card p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${product.status==="pending"?"chip-warning":"chip-success"}`}>
              {product.status==="pending"?<T k="salePending"/>:<T k="available"/>}</span>
            <span className="chip">{product.condition}</span>
            <span className="faint text-sm font-medium">{product.category}</span>
          </div>
          <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight md:text-4xl">{product.title}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
            <span className="text-4xl font-bold tracking-tight">{formatPrice(product.price)}</span>
            {product.price!=null && product.compareAtPrice!=null && product.compareAtPrice>product.price &&
              <span className="faint text-lg font-semibold line-through">{formatPrice(product.compareAtPrice)}</span>}
          </div>
          <ProductActions price={formatPrice(product.price)} title={product.title} slug={product.slug} />
          <ul className="muted mt-4 grid gap-1.5 text-[15px]">
            <li className="flex gap-2"><MapPin size={17}/>Austin &amp; surrounding areas within 60 miles — local pickup, no delivery promised</li>
            <li className="flex gap-2"><Eye size={17}/>Inspect and test before paying</li>
            <li className="flex gap-2"><Banknote size={17}/>Cash only · firm price · first come, first served</li>
          </ul>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-[15px]">
            <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
              <dt className="faint text-[13px] font-semibold"><T k="condition"/></dt>
              <dd className="mt-0.5 font-semibold">{product.condition}</dd></div>
            {product.batteryHealth && <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
              <dt className="faint flex items-center gap-1 text-[13px] font-semibold"><BatteryMedium size={15}/><T k="battery"/></dt>
              <dd className="mt-0.5 font-semibold">{product.batteryHealth}</dd></div>}
            {product.storage && <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
              <dt className="faint flex items-center gap-1 text-[13px] font-semibold"><HardDrive size={15}/><T k="storage"/></dt>
              <dd className="mt-0.5 font-semibold">{product.storage}</dd></div>}
            {product.carrierLock && <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
              <dt className="faint flex items-center gap-1 text-[13px] font-semibold"><Signal size={15}/><T k="carrier"/></dt>
              <dd className="mt-0.5 font-semibold">{product.carrierLock}</dd></div>}
            {(product.included.length>0 || product.accessories) && <div className="col-span-2 rounded-2xl bg-[var(--surface-2)] p-3.5">
              <dt className="faint flex items-center gap-1 text-[13px] font-semibold"><PackageCheck size={15}/><T k="included"/></dt>
              <dd className="mt-0.5 font-semibold">{product.included.length?product.included.join(", "):product.accessories}</dd></div>}
          </dl>
          {product.summary && <p className="muted mt-4 leading-7">{product.summary}</p>}
          {unlocked && <p className="mt-4 font-semibold text-[var(--success)]">
            Factory unlocked for all carriers — No SIM Restrictions.<br/>
            Desbloqueado para todas las compañías — Sin restricciones de SIM.</p>}
          {product.defects && <p className="mt-4 rounded-2xl bg-[var(--warning-soft)] p-4 text-[15px] leading-6 text-[var(--warning)]">
            <b><T k="pleaseNote"/>:</b> {product.defects}</p>}
          <div className="mt-6"><ShareButton path={`/products/${product.slug}`} title={product.title}/></div></div>
          <div id="inquire" className="scroll-mt-24"><InquiryForm productId={product.id} slug={product.slug} title={product.title} price={formatPrice(product.price)}/>
          <p className="faint mt-3 flex items-center justify-center gap-1.5 text-center text-sm"><MapPin size={15} /><T k="pickupLine"/></p>
          {product.highlights.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight"><T k="keyDetails"/></h2>
            <div className="mt-3 grid gap-2.5">{product.highlights.map(item=>(
              <div key={item} className="flex gap-2.5 text-[15px]">
                <Check size={18} className="mt-0.5 shrink-0 text-[var(--success)]" /><span>{item}</span></div>))}</div></div>}
          {specs.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight"><T k="specifications"/></h2>
            <dl className="mt-3 grid gap-2.5 text-[15px]">{specs.map(([k,v])=>(
              <div key={k} className="flex justify-between gap-4">
                <dt className="faint">{k}</dt><dd className="text-right font-medium">{v}</dd></div>))}</dl></div>}
          {product.included.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight"><T k="whatsIncluded"/></h2>
            <ul className="muted mt-3 grid gap-1.5 text-[15px]">
              {product.included.map(item=><li key={item}>{item}</li>)}</ul></div>}
          {product.notes.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight"><T k="purchaseNotes"/></h2>
            <ul className="muted mt-3 grid gap-1.5 text-[15px]">
              {product.notes.map(item=><li key={item}>{item}</li>)}</ul></div>}
        </div></aside>
      </div>
      {related.length>0 && <section className="mt-16">
        <h2 className="text-2xl font-bold tracking-tight"><T k="youMayLike"/></h2>
        <div className="dd-products mt-5">
          {related.map(p=><ProductCard key={p.slug} product={p}/>)}</div></section>}
    </div>);
}

export default function ProductPage(props:{params:Promise<{slug:string}>}) {
  return (<StorefrontShell><ProductContent {...props} /></StorefrontShell>);
}
