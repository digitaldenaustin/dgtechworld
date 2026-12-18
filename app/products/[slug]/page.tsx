import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatPrice, getPublicProduct, getPublicProducts } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }:{params:Promise<{slug:string}>}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProduct(slug);
  if (!p) return { title: "Product not found" };
  const url = `https://www.dgtechworld.com/products/${p.slug}`;
  return { title: `${p.title} — ${formatPrice(p.price)} in North Austin`,
    description: `${p.summary} Local pickup in North Austin, Pflugerville and Round Rock. Inspect and test before paying.`,
    alternates: { canonical: url },
    openGraph: { title: p.title, description: p.summary, url, type: "website",
      images: p.images[0] ? [p.images[0]] : [] } };
}
export default async function ProductPage({ params }:{params:Promise<{slug:string}>}) {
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
      url:`https://www.dgtechworld.com/products/${product.slug}` } };
  const unlocked = /no sim restrictions/i.test(product.carrierLock ?? "");
  return (
    <div className="container py-12">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />
      <Link href="/inventory" className="font-bold text-blue-600">← Back to inventory</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_.9fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          {product.images.map((image,i)=>(
            <div key={image} className={`relative overflow-hidden rounded-3xl bg-white ${i===0?"sm:col-span-2 aspect-[16/10]":"aspect-[4/3]"}`}>
              <Image src={image} alt={`${product.title} photo ${i+1}`} fill
                className="object-cover" sizes="(max-width:1024px) 100vw, 55vw" priority={i===0}/>
            </div>))}
        </div>
        <aside><div className="sticky top-28 card shadow-soft p-7 md:p-9">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black uppercase text-emerald-800">
              {product.status==="pending"?"Pending":"Available"}</span>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-black uppercase text-blue-800">{product.condition}</span>
          </div>
          <h1 className="mt-5 text-4xl font-black leading-tight">{product.title}</h1>
          <div className="mt-5 text-4xl font-black">{formatPrice(product.price)}</div>
          <p className="mt-5 leading-7 text-slate-600">{product.summary}</p>
          {unlocked && <p className="mt-3 font-bold text-emerald-700">
            Factory unlocked for all carriers — No SIM Restrictions.<br/>
            Desbloqueado para todas las compañías — Sin restricciones de SIM.</p>}
          {product.defects && <p className="mt-3 rounded-2xl bg-amber-50 p-4 text-amber-900">
            <b>Please note:</b> {product.defects}</p>}
          <a href={`mailto:digitaldenaustin@gmail.com?subject=${encodeURIComponent(`Purchase request: ${product.title}`)}`}
            className="mt-7 block rounded-2xl bg-blue-600 px-5 py-4 text-center font-black text-white">
            Request to purchase</a>
          <p className="mt-3 text-center text-sm text-slate-500">
            Cash only · Firm price · No trades · North Austin pickup · Test before paying</p>
          <div className="mt-8 border-t border-slate-200 pt-7"><h2 className="text-lg font-black">Key details</h2>
            <div className="mt-4 grid gap-3">{product.highlights.map(item=>(
              <div key={item} className="flex gap-3"><span className="text-emerald-600">✓</span><span>{item}</span></div>))}</div></div>
          <div className="mt-8 border-t border-slate-200 pt-7"><h2 className="text-lg font-black">Included</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
              {product.included.map(item=><li key={item}>{item}</li>)}</ul></div>
          <div className="mt-8 border-t border-slate-200 pt-7"><h2 className="text-lg font-black">Purchase notes</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
              {product.notes.map(item=><li key={item}>{item}</li>)}</ul></div>
        </div></aside>
      </div>
      {related.length>0 && <section className="mt-16">
        <h2 className="text-3xl font-black">Related items</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {related.map(p=><ProductCard key={p.slug} product={p}/>)}</div></section>}
    </div>);
}
