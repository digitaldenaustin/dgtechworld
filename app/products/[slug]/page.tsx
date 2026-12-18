import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatPrice, getPublicProduct, getPublicProducts } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { ChevronLeft, Check, MapPin, ImageOff } from "lucide-react";
import { StorefrontShell } from "@/components/StorefrontShell";
import { SERVICE_AREAS } from "@/lib/brand";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }:{params:Promise<{slug:string}>}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProduct(slug);
  if (!p) return { title: "Product not found" };
  const url = `https://www.dgtechworld.com/products/${p.slug}`;
  return { title: `${p.title} — ${formatPrice(p.price)} | Digital Den Austin`,
    description: `${p.summary} Serving Austin and surrounding communities within 60 miles, including Round Rock, Leander, San Marcos and Killeen. Austin-area pickup; inspect and test before paying.`,
    alternates: { canonical: url },
    openGraph: { title: p.title, description: p.summary, url, type: "website",
      images: p.images[0] ? [p.images[0]] : [] } };
}
async function ProductContent({ params }:{params:Promise<{slug:string}>}) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);
  if (!product) notFound();
  const { products } = await getPublicProducts();
  const related = products.filter(p=>p.slug!==slug && p.category===product.category).slice(0,4);
  const jsonLd = { "@context":"https://schema.org", "@type":"Product",
    name: product.title, description: product.summary, brand: {"@type":"Brand",name:product.brand},
    image: product.images, sku: product.slug,
    offers: { "@type":"Offer", priceCurrency:"USD",
      ...(product.price!=null?{price:product.price}:{}),
      availability: product.status==="available"
        ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
      url:`https://www.dgtechworld.com/products/${product.slug}`,
      seller: { "@type":"Organization", name:"Digital Den Austin",
        url:"https://www.dgtechworld.com",
        areaServed: SERVICE_AREAS.map(name => ({ "@type":"City", name })) } } };
  const unlocked = /no sim restrictions/i.test(product.carrierLock ?? "");
  const specs = Object.entries(product.specs ?? {});
  return (
    <div className="container py-8 md:py-12">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />
      <Link href="/inventory" className="inline-flex items-center gap-1 font-semibold text-[var(--brand)]">
        <ChevronLeft size={18} />All inventory</Link>
      <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-12">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {product.images.length ? product.images.map((image,i)=>(
            <div key={image} className={`relative overflow-hidden rounded-[20px] bg-[var(--surface-2)] ${i===0?"sm:col-span-2 aspect-[16/10]":"aspect-[4/3]"}`}>
              <Image src={image} alt={`${product.title} photo ${i+1}`} fill
                className="object-cover" sizes="(max-width:1024px) 100vw, 55vw" priority={i===0}/>
            </div>))
          : <div className="faint grid aspect-[16/10] place-items-center rounded-[20px] bg-[var(--surface-2)] sm:col-span-2">
              <span className="grid justify-items-center gap-2 text-sm font-medium">
                <ImageOff size={28} strokeWidth={1.6} />Photos coming soon</span></div>}
        </div>
        <aside><div className="card p-6 md:p-8 lg:sticky lg:top-24">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${product.status==="pending"?"chip-warning":"chip-success"}`}>
              {product.status==="pending"?"Sale Pending":"Available"}</span>
            <span className="chip">{product.condition}</span>
            <span className="faint text-sm font-medium">{product.category}</span>
          </div>
          <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight md:text-4xl">{product.title}</h1>
          <div className="mt-3 text-4xl font-bold tracking-tight">{formatPrice(product.price)}</div>
          {product.summary && <p className="muted mt-4 leading-7">{product.summary}</p>}
          {unlocked && <p className="mt-4 font-semibold text-[var(--success)]">
            Factory unlocked for all carriers — No SIM Restrictions.<br/>
            Desbloqueado para todas las compañías — Sin restricciones de SIM.</p>}
          {product.defects && <p className="mt-4 rounded-2xl bg-[var(--warning-soft)] p-4 text-[15px] leading-6 text-[var(--warning)]">
            <b>Please note:</b> {product.defects}</p>}
          <a href={`mailto:digitaldenaustin@gmail.com?subject=${encodeURIComponent(`Purchase request: ${product.title}`)}`}
            className="btn mt-6 w-full" style={{minHeight:52,fontSize:16}}>Request to purchase</a>
          <p className="faint mt-3 flex items-center justify-center gap-1.5 text-center text-sm">
            <MapPin size={15} />Austin-area pickup · Exact location shared once arranged · Cash only · Firm price · Test before paying</p>
          {product.highlights.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight">Key details</h2>
            <div className="mt-3 grid gap-2.5">{product.highlights.map(item=>(
              <div key={item} className="flex gap-2.5 text-[15px]">
                <Check size={18} className="mt-0.5 shrink-0 text-[var(--success)]" /><span>{item}</span></div>))}</div></div>}
          {specs.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight">Specifications</h2>
            <dl className="mt-3 grid gap-2.5 text-[15px]">{specs.map(([k,v])=>(
              <div key={k} className="flex justify-between gap-4">
                <dt className="faint">{k}</dt><dd className="text-right font-medium">{v}</dd></div>))}</dl></div>}
          {product.included.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight">What&apos;s included</h2>
            <ul className="muted mt-3 grid gap-1.5 text-[15px]">
              {product.included.map(item=><li key={item}>{item}</li>)}</ul></div>}
          {product.notes.length>0 && <div className="mt-7 border-t border-[var(--line)] pt-6">
            <h2 className="font-semibold tracking-tight">Purchase notes</h2>
            <ul className="muted mt-3 grid gap-1.5 text-[15px]">
              {product.notes.map(item=><li key={item}>{item}</li>)}</ul></div>}
        </div></aside>
      </div>
      {related.length>0 && <section className="mt-16">
        <h2 className="text-2xl font-bold tracking-tight">You may also like</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {related.map(p=><ProductCard key={p.slug} product={p}/>)}</div></section>}
    </div>);
}

export default function ProductPage(props:{params:Promise<{slug:string}>}) {
  return (<StorefrontShell><ProductContent {...props} /></StorefrontShell>);
}
