import type { Metadata } from "next";
import { getPublicProducts } from "@/lib/products";
import { StorefrontShell } from "@/components/StorefrontShell";
import { HomeSections } from "@/components/HomeSections";
import { HERO_HEADLINE, HERO_TAGLINE } from "@/lib/brand";
export const metadata: Metadata = {
  title: `Digital Den Austin | ${HERO_HEADLINE}`,
  description: `${HERO_TAGLINE} Tested used iPhones, gaming consoles, MacBooks and cameras for buyers and sellers in Austin, Round Rock, Cedar Park, Georgetown and nearby communities — inspect and test before paying.`,
  alternates: { canonical: "/" },
  openGraph: { title: `Digital Den Austin | ${HERO_HEADLINE}`,
    description: `${HERO_TAGLINE} Serving Austin and surrounding communities within 60 miles.` } };
export const dynamic = "force-dynamic";
async function HomeContent() {
  const { products } = await getPublicProducts();
  return <HomeSections products={products} />;
}
export default function Home() {
  return (<StorefrontShell><HomeContent /></StorefrontShell>);
}
