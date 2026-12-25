import type { Metadata } from "next";
import { getPublicProducts } from "@/lib/products";
import { StorefrontShell } from "@/components/StorefrontShell";
import { HomeSections } from "@/components/HomeSections";
import { HERO_HEADLINE, HERO_TAGLINE } from "@/lib/brand";
export const metadata: Metadata = {
  title: `DigitalDen | ${HERO_HEADLINE}`,
  description: `${HERO_TAGLINE} Tested used iPhones, gaming consoles, MacBooks and cameras for buyers and sellers in Austin, Round Rock, Cedar Park, Georgetown and nearby communities — inspect and test before paying.`,
  alternates: { canonical: "/" },
  openGraph: { title: `DigitalDen | ${HERO_HEADLINE}`, type: "website", siteName: "DigitalDen", url: "https://dgtechworld.com",
    description: `${HERO_TAGLINE} Serving Austin and surrounding communities within 60 miles.`,
    images: [{ url: "/images/marketing/hero.webp", width: 1440, height: 810, alt: "DigitalDen — Buy smarter. Sell easier." }] },
  twitter: { card: "summary_large_image", title: `DigitalDen | ${HERO_HEADLINE}`,
    description: `${HERO_TAGLINE} Serving Austin and surrounding communities within 60 miles.`,
    images: ["/images/marketing/hero.webp"] } };
export const dynamic = "force-dynamic";
async function HomeContent() {
  const { products, unavailable } = await getPublicProducts();
  return <HomeSections unavailable={unavailable} products={products} />;
}
export default function Home() {
  return (<StorefrontShell><HomeContent /></StorefrontShell>);
}
