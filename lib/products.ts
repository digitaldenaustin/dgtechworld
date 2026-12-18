import type { Product } from "./types";
import { seedProducts } from "./seed";
export type { Product, ProductStatus } from "./types";
export { CATEGORIES } from "./types";

/** Data layer: Supabase `public_products` view when configured (published
 *  available/pending only, no private fields), else labeled local seed data.
 *  Storefront and admin share this catalog source. */
export async function getPublicProducts(): Promise<{products: Product[]; source: "supabase"|"seed"}> {
  try {
    const { createClient, supabaseConfigured } = await import("./supabase/server");
    if (supabaseConfigured()) {
      const supabase = await createClient();
      if (supabase) {
        const { data, error } = await supabase.from("public_products").select("*")
          .order("created_at", { ascending: false });
        if (!error && data) {
          return { source: "supabase", products: data.map((r: Record<string, unknown>) => ({
            id: String(r.id), slug: String(r.slug), title: String(r.title),
            shortTitle: String(r.short_title ?? r.title), category: String(r.category),
            brand: String(r.brand), model: (r.model as string) ?? undefined,
            storage: (r.storage as string) ?? undefined, color: (r.color as string) ?? undefined,
            condition: String(r.condition), status: r.status as Product["status"],
            isPublished: true, summary: String(r.summary ?? ""),
            description: (r.description as string) ?? undefined,
            highlights: (r.highlights as string[]) ?? [], included: (r.included as string[]) ?? [],
            notes: (r.notes as string[]) ?? [], defects: (r.defects as string) ?? undefined,
            testingNotes: (r.testing_notes as string) ?? undefined,
            batteryHealth: (r.battery_health as string) ?? undefined,
            carrierLock: (r.carrier_lock as string) ?? undefined,
            price: r.price == null ? null : Number(r.price),
            images: Array.isArray(r.images)
              ? (r.images as {storage_path:string}[]).map(i =>
                  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${i.storage_path}`)
              : [],
            listingDate: (r.listing_date as string) ?? undefined,
            createdAt: (r.created_at as string) ?? undefined,
          })) };
        }
      }
    }
  } catch { /* fall through to seed */ }
  return { source: "seed", products: seedProducts.filter(p => p.isPublished &&
    (p.status === "available" || p.status === "pending")) };
}
export async function getPublicProduct(slug: string) {
  const { products } = await getPublicProducts();
  return products.find(p => p.slug === slug);
}
export { formatPrice, slugify } from "./format";
