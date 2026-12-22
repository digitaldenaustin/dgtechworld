import type { Product } from "./types";
import { seedProducts } from "./seed";
export type { Product, ProductStatus } from "./types";
export { CATEGORIES } from "./types";

/** Data layer: Supabase `public_products` view when configured (published
 *  available/pending only, no private fields), else labeled local seed data.
 *  Storefront and admin share this catalog source. */
export async function getPublicProducts({includePhotos=true}:{includePhotos?:boolean}={}): Promise<{products: Product[]; source: "supabase"|"seed"; unavailable?:boolean}> {
  try {
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (url && key && !key.startsWith("sb_secret_")) {
      // Keep storefront reads independent of admin sessions and stale cookies.
      const {createClient}=await import("@supabase/supabase-js");
      const supabase=createClient(url,key,{
        auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
        global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})}
      });
      if (supabase) {
        const { data, error } = await supabase.from("public_products").select("*")
          .order("created_at", { ascending: false });
        if(error) console.error("Public catalog query failed",error.code||"connection");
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
            included: (r.included as string[]) ?? [],
            notes: (r.notes as string[]) ?? [], defects: (r.defects as string) ?? undefined,
            testingNotes: (r.testing_notes as string) ?? undefined,
            batteryHealth: (r.battery_health as string) ?? undefined,
            carrierLock: r.unlocked ? "Factory unlocked — No SIM Restrictions" : (r.carrier as string) ?? undefined,
            accessories: (r.accessories as string) ?? undefined,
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
            images: !includePhotos ? [] : await resolveImageUrls(supabase,
              Array.isArray(r.images)
                ? (r.images as {storage_path:string}[]).map(i => i.storage_path).filter(Boolean)
                : []),
            listingDate: (r.listing_date as string) ?? undefined,
            createdAt: (r.created_at as string) ?? undefined,
          })));
          return { source: "supabase", products };
        }
      }
    }
  } catch { console.error("Catalog unavailable"); }
  if (process.env.NODE_ENV==="production" || process.env.NEXT_PUBLIC_SUPABASE_URL) return {source:"supabase",products:[],unavailable:true};
  return { source: "seed", products: seedProducts.filter(p => p.isPublished &&
    (p.status === "available" || p.status === "pending")) };
}
export async function getPublicProduct(slug: string) {
  const { products } = await getPublicProducts();
  return products.find(p => p.slug === slug);
}
export { formatPrice, slugify } from "./format";
