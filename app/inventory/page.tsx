import type { Metadata } from "next";
import Link from "next/link";
import { Search, PackageSearch } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { getPublicProducts, CATEGORIES } from "@/lib/products";
import { StorefrontShell } from "@/components/StorefrontShell";
export const metadata: Metadata = {
  title: "Available Used Electronics — Serving Austin and Surrounding Communities",
  description: "Browse tested used iPhones, PS5 consoles, MacBooks, cameras and electronics. Quality electronics, competitive prices and local transactions for Austin, Pflugerville, Georgetown, Kyle and surrounding communities within 60 miles.",
  alternates: { canonical: "/inventory" } };
export const dynamic = "force-dynamic";
/* Friendly shortcuts map to the stored categories. */
const ALIASES: Record<string, string[]> = {
  Computers: ["Computers", "Laptops"],
  Accessories: ["Audio", "Wearables"],
};
async function InventoryContent({ searchParams }:
  { searchParams: Promise<{category?:string; search?:string; sort?:string}> }) {
  const { category = "", search = "", sort = "" } = await searchParams;
  const { products } = await getPublicProducts();
  const wanted = ALIASES[category] ?? (category ? [category] : []);
  let list = products.filter(p =>
    (!wanted.length || wanted.includes(p.category)) &&
    (!search || `${p.title} ${p.brand} ${p.category} ${p.summary}`.toLowerCase()
      .includes(search.toLowerCase())));
  if (sort === "price-asc") list = [...list].sort((a,b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  if (sort === "price-desc") list = [...list].sort((a,b) => (b.price ?? -1) - (a.price ?? -1));
  const chips = ["", "Phones", "Gaming", "Computers", "Cameras", "Accessories"];
  return (
    <div className="container py-10 md:py-14">
      <p className="eyebrow">Buy Tech</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">Available now</h1>
      <p className="muted mt-3 max-w-2xl text-lg leading-8">
        Every listing uses photos of the exact item, with clear notes on condition,
        testing and what&apos;s included. Serving Austin and surrounding communities
        within 60 miles — exact pickup location shared once a pickup is arranged.</p>

      <div className="no-scrollbar -mx-4 mt-7 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {chips.map(c => (
          <Link key={c || "all"} href={c ? `/inventory?category=${c}` : "/inventory"}
            aria-current={category === c ? "page" : undefined}
            className={`chip shrink-0 !px-4 !py-2 !text-sm transition hover:bg-[var(--surface-3)] ${
              category === c ? "!bg-[var(--text)] !text-[var(--surface)]" : ""}`}>
            {c || "All"}</Link>))}
      </div>

      <form method="get" className="mt-4 grid gap-2.5 sm:grid-cols-[1fr_auto_auto_auto]">
        {category && <input type="hidden" name="category" value={category} />}
        <label className="relative block">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]" />
          <input name="search" defaultValue={search} placeholder="Search iPhone, PS5, MacBook…"
            className="input !pl-11" aria-label="Search inventory" />
        </label>
        <select name="category" defaultValue={category} className="input sm:w-auto" aria-label="Category">
          <option value="">All categories</option>
          {[...CATEGORIES, "Accessories"].map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="sort" defaultValue={sort} className="input sm:w-auto" aria-label="Sort">
          <option value="">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <button className="btn" type="submit">Search</button>
      </form>

      <p className="faint mt-5 text-sm font-medium">
        {list.length} item{list.length === 1 ? "" : "s"}{category ? ` in ${category}` : ""}</p>
      {list.length
        ? <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map(p => <ProductCard key={p.slug} product={p} />)}</div>
        : <div className="card mt-4 grid justify-items-center gap-3 px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--text-3)]">
              <PackageSearch size={26} strokeWidth={1.7} /></span>
            <h2 className="text-xl font-semibold tracking-tight">
              {products.length ? "Nothing matches that search" : "Fresh inventory is being tested"}</h2>
            <p className="muted max-w-md">
              {products.length
                ? "Try a different search or category — new items are added as they're tested."
                : "Devices are checked and photographed before listing, so nothing is live right now. Check back soon."}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link href="/sell" className="btn">Sell Your Tech</Link>
              <a href="mailto:digitaldenaustin@gmail.com?subject=Looking%20for%20a%20device"
                className="btn-ghost">Ask about a device</a>
            </div>
          </div>}
    </div>);
}

export default function InventoryPage(props:
  { searchParams: Promise<{category?:string; search?:string; sort?:string}> }) {
  return (<StorefrontShell><InventoryContent {...props} /></StorefrontShell>);
}
