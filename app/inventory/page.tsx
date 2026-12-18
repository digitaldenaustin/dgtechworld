import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { getPublicProducts, CATEGORIES } from "@/lib/products";
export const metadata: Metadata = {
  title: "Available Used Electronics in North Austin",
  description: "Browse tested used iPhones, PS5 consoles, MacBooks, cameras and electronics available for local pickup in North Austin, Pflugerville and Round Rock.",
  alternates: { canonical: "/inventory" } };
export const dynamic = "force-dynamic";
export default async function InventoryPage({ searchParams }:
  { searchParams: Promise<{category?:string; search?:string; sort?:string}> }) {
  const { category="", search="", sort="" } = await searchParams;
  const { products } = await getPublicProducts();
  let list = products.filter(p =>
    (!category || p.category===category) &&
    (!search || `${p.title} ${p.brand} ${p.category} ${p.summary}`.toLowerCase()
      .includes(search.toLowerCase())));
  if (sort==="price-asc") list=[...list].sort((a,b)=>(a.price??1e9)-(b.price??1e9));
  if (sort==="price-desc") list=[...list].sort((a,b)=>(b.price??-1)-(a.price??-1));
  return (
    <div className="container py-14">
      <div className="max-w-3xl">
        <div className="text-sm font-black uppercase tracking-widest text-blue-600">Live inventory</div>
        <h1 className="mt-3 text-5xl font-black">Tested electronics available now</h1>
        <p className="mt-5 text-lg leading-8 text-slate-600">Every listing uses photos of the exact item and clear notes about condition, testing, and included accessories. Local pickup in North Austin.</p>
      </div>
      <form method="get" className="card mt-8 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <input name="search" defaultValue={search} placeholder="Search iPhone, PS5, MacBook…"
          className="input" aria-label="Search inventory" />
        <select name="category" defaultValue={category} className="input" aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <select name="sort" defaultValue={sort} className="input" aria-label="Sort">
          <option value="">Newest</option><option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <button className="btn justify-center" type="submit">Search</button>
      </form>
      <p className="mt-4 text-sm font-bold text-slate-500">{list.length} item{list.length===1?"":"s"} found</p>
      {list.length
        ? <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.map(p=><ProductCard key={p.slug} product={p}/>)}</div>
        : <div className="card mt-6 p-8 text-slate-600">No matching items. Try another search,
            or <a className="font-bold text-blue-600" href="mailto:digitaldenaustin@gmail.com">email us</a> what you are looking for.</div>}
    </div>);
}
