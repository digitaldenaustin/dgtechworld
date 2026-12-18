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
          const { resolveImageUrls } = await import("./supabase/images");
          const products = await Promise.all(data.map(async (r: Record<string, unknown>) => ({

            id: String(r.id), slug: String(r.slug), title: String(r.title),
            shortTitle: String(r.short_title ?? r.title), category: String(r.category),
            brand: String(r.brand ?? ""), model: (r.model as string) ?? undefined,
            storage: (r.storage as string) ?? undefined, color: (r.color as string) ?? undefined,
            condition: String(r.condition), status: r.status as Product["status"],
            isPublished: true, summary: String(r.summary ?? ""),
            description: (r.description as string) ?? undefined,
            highlights: (r.highlights as string[]) ?? [],
            included: Array.isArray(r.included_accessories) ? r.included_accessories as string[]
              : typeof r.included_accessories === "string" && r.included_accessories
                ? r.included_accessories.split(",").map(x=>x.trim()).filter(Boolean) : [],
            notes: (r.notes as string[]) ?? [], defects: (r.defects as string) ?? undefined,
            testingNotes: (r.testing_notes as string) ?? undefined,
            batteryHealth: (r.battery_health as string) ?? undefined,
            carrierLock: r.unlocked ? "Factory unlocked — No SIM Restrictions" : (r.carrier as string) ?? undefined,
            accessories: typeof r.included_accessories === "string" ? r.included_accessories : undefined,
            boxIncluded: (r.box_included as boolean) ?? undefined,
            specs: (r.specs as Record<string,string>) ?? {},
            stock: r.quantity == null ? 1 : Number(r.quantity),
            featured: Boolean(r.featured),
            // DB money is integer cents; 0 = "contact for price". UI = dollars.
            price: r.price_cents == null || Number(r.price_cents) === 0
              ? null : Number(r.price_cents) / 100,
            compareAtPrice: r.compare_at_price_cents == null
              ? null : Number(r.compare_at_price_cents) / 100,
            // Private bucket: sign published images server-side (1h TTL).
            // Anon storage RLS only allows signing published non-test items.
            images: await resolveImageUrls(supabase,
              Array.isArray(r.images)
                ? (r.images as {url:string}[]).map(i => i.url).filter(Boolean)
                : []),
            listingDate: (r.listing_date as string) ?? undefined,
            createdAt: (r.created_at as string) ?? undefined,
          })));
          return { source: "supabase", products };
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
