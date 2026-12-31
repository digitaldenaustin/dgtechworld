import { cache } from "react";
import { ListingFallback } from "@/components/ListingFallback";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatPrice, getPublicProducts } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { ChevronLeft } from "lucide-react";
import { T } from "@/components/Language";
import { ItemFacts, ItemHead } from "@/components/ItemDetails";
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
  return (
    <div className="container pb-28 pt-4 md:py-10">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}} />
      <Link href="/inventory" className="inline-flex min-h-11 items-center gap-1 text-[17px] font-semibold text-[var(--brand)]">
        <ChevronLeft size={18} /><T k="allInventory"/></Link>
      <div className="mt-5 grid grid-cols-1 [&>*]:min-w-0 [overflow-wrap:anywhere] gap-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-12">
        <ProductGallery images={product.images} title={product.title} />
        <aside><div className="card p-6 md:p-8">
          <ItemHead product={product} />
          <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight md:text-4xl">{product.title}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
            <span className="text-4xl font-bold tracking-tight">{formatPrice(product.price)}</span>
            {product.price!=null && product.compareAtPrice!=null && product.compareAtPrice>product.price &&
              <span className="faint text-lg font-semibold line-through">{formatPrice(product.compareAtPrice)}</span>}
          </div>
          <ProductActions price={formatPrice(product.price)} title={product.title} slug={product.slug} />
          <ItemFacts product={product} /></div>
          <div id="inquire" className="scroll-mt-32"><InquiryForm productId={product.id} slug={product.slug} title={product.title} price={formatPrice(product.price)}/>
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
