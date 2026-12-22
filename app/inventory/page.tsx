import type { Metadata } from "next";
import { getPublicProducts } from "@/lib/products";
import { StorefrontShell } from "@/components/StorefrontShell";
import { InventorySections } from "@/components/InventorySections";
export const metadata: Metadata = {
  title: "Available Used Electronics — Serving Austin and Surrounding Communities",
  description: "Browse tested used iPhones, PS5 consoles, MacBooks, cameras and electronics. Quality electronics, competitive prices and local transactions for Austin, Pflugerville, Georgetown, Kyle and surrounding communities within 60 miles.",
  alternates: { canonical: "/inventory" } };
export const dynamic = "force-dynamic";
async function InventoryContent({ searchParams }:
  { searchParams: Promise<{category?:string; search?:string; sort?:string; maxPrice?:string}> }) {
  const { category="", search="", sort="", maxPrice="" } = await searchParams;
  const { products, unavailable } = await getPublicProducts();
  return <InventorySections unavailable={unavailable} products={products} category={category} search={search} sort={sort} maxPrice={maxPrice}/>;
}
export default function InventoryPage(props:
  { searchParams: Promise<{category?:string; search?:string; sort?:string; maxPrice?:string}> }) {
  return (<StorefrontShell><InventoryContent {...props} /></StorefrontShell>);
}
