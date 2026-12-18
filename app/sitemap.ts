import type { MetadataRoute } from "next";
import { getPublicProducts } from "@/lib/products";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://www.dgtechworld.com";
  const { products } = await getPublicProducts();
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/inventory`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/sell`, changeFrequency: "monthly", priority: 0.6 },
    ...products.map(p => ({ url: `${base}/products/${p.slug}`,
      changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
