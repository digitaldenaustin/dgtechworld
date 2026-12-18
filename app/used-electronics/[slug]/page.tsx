import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProducts } from "@/lib/products";
import { LANDING_PAGES, landingBySlug } from "@/lib/phase4";
import { SERVICE_AREAS } from "@/lib/brand";
import { ProductCard } from "@/components/ProductCard";
import { StorefrontShell } from "@/components/StorefrontShell";

export const dynamic = "force-dynamic";
export function generateStaticParams(){ return LANDING_PAGES.map(p=>({slug:p.slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params; const page=landingBySlug(slug);
  if(!page) return {title:"Not found"};
  const url=`https://www.dgtechworld.com/used-electronics/${page.slug}`;
  return { title:page.title, description:page.description,
    alternates:{canonical:url},
    openGraph:{title:page.title,description:page.description,url,type:"website"} };
}
export default async function LandingPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params; const page=landingBySlug(slug);
  if(!page) notFound();
  const {products}=await getPublicProducts();
  const items=page.category?products.filter(p=>p.category===page.category):[];
  const jsonLd=[{ "@context":"https://schema.org","@type":"WebPage",name:page.title,
      description:page.description,
      about:{"@type":"Organization",name:"Digital Den Austin",
        url:"https://www.dgtechworld.com",
        areaServed:SERVICE_AREAS.map(name=>({"@type":"City",name}))} },
    { "@context":"https://schema.org","@type":"FAQPage",
      mainEntity:page.faqs.map(f=>({"@type":"Question",name:f.q,
        acceptedAnswer:{"@type":"Answer",text:f.a}})) },
    ...(items.length?[{ "@context":"https://schema.org","@type":"ItemList",
      itemListElement:items.map((p,i)=>({"@type":"ListItem",position:i+1,
        url:`https://www.dgtechworld.com/products/${p.slug}`,name:p.title})) }]:[])];
  return (<StorefrontShell><div className="container py-10 md:py-14">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}}/>
    <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{page.heading}</h1>
    <p className="muted mt-4 max-w-3xl text-lg">{page.intro}</p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Link href={page.category?`/inventory?category=${page.category}`:"/sell"} className="btn">
        {page.category?"Shop available inventory":"Sell your tech"}</Link>
      <Link href="/sell" className="btn-ghost">Sell your tech</Link>
    </div>
    {items.length>0&&<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(p=><ProductCard key={p.id} product={p}/>)}</div>}
    {page.category&&items.length===0&&<p className="muted mt-10">
      No verified {page.category.toLowerCase()} inventory is published right now — check the full inventory or send a wanted-device request via Sell/Contact. We never list stock we do not have.</p>}
    <section className="mt-12 grid gap-4">
      <h2 className="text-2xl font-bold tracking-tight">Frequently asked questions</h2>
      {page.faqs.map(f=>(<div key={f.q} className="card p-5">
        <h3 className="font-bold">{f.q}</h3><p className="muted mt-1">{f.a}</p></div>))}
    </section>
    <nav className="mt-10 flex flex-wrap gap-2" aria-label="More categories">
      {LANDING_PAGES.filter(p=>p.slug!==page.slug).map(p=>
        <Link key={p.slug} href={`/used-electronics/${p.slug}`} className="chip">{p.heading}</Link>)}
    </nav>
  </div></StorefrontShell>);
}
