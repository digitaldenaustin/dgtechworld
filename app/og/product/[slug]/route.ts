import { getPublicProduct } from "@/lib/products";
export const dynamic = "force-dynamic";
/* Stable Open Graph image for a published product. Product photos live in a
   private bucket behind 1-hour signed URLs; embedding a signed URL in
   og:image breaks Facebook previews once it expires (FB caches the URL).
   This route re-signs server-side per request and streams the exact-item
   photo, so the shared URL never expires. Only published products resolve
   (getPublicProduct reads public_products); anything else 404s. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProduct(slug);
  const src = p?.images[0];
  if (!p || !src) return new Response("Not found", { status: 404 });
  const upstream = await fetch(src.startsWith("http") ? src : `https://www.dgtechworld.com${src}`);
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "image/jpeg",
      "cache-control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
