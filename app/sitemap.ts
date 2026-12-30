import { markets } from "@/lib/sellMarkets";
import type { MetadataRoute } from "next";
import { getPublicProducts } from "@/lib/products";
import { LANDING_PAGES } from "@/lib/phase4";
// Keep catalog network calls out of the build and omit private photo signing.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://dgtechworld.com";
  const { products, unavailable } = await getPublicProducts({includePhotos:false});
  if (unavailable && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error("Cannot refresh sitemap while the public catalog is unavailable");
  }
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/inventory`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/request-device`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/sell`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    ...markets.map(m => ({ url: base + "/sell/" + m.slug, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...LANDING_PAGES.filter(p => p.slug !== "sell-iphone-austin").map(p => ({ url: `${base}/used-electronics/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map(p => ({ url: `${base}/products/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
