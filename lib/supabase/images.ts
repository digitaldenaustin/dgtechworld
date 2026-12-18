/** Product photos live in the PRIVATE `product-images` bucket so draft /
 *  unpublished / TEST photos are never publicly readable.
 *  `product_images.storage_path` stores the storage PATH (external http(s) URLs and
 *  local /products/... seed paths pass through unchanged). Display uses
 *  short-lived signed URLs (1 hour), generated per request: storefront pages
 *  are force-dynamic and the admin resolves on load, so expiry is a
 *  non-issue in normal use. Anon can only sign images of published,
 *  non-test, available/pending products (storage RLS via
 *  public.is_published_image); admins can sign any product image. */
export const SIGNED_URL_TTL_SECONDS = 3600;

export const isStoragePath = (v: string) =>
  !!v && !/^(https?:|data:|blob:|\/)/.test(v);

/** Signed Supabase URLs must bypass the Next.js image optimizer:
 *  (1) their host is not in next.config remotePatterns, so the optimizer
 *      rejects them and public cards render blank (admin uses plain <img>,
 *      which is why thumbnails worked there);
 *  (2) the optimizer would cache a copy keyed by the signed URL that could
 *      outlive the 1h signature / an unpublish, leaking a private photo.
 *  Serving the signed URL directly keeps expiry + storage RLS authoritative.
 *  Any other remote URL not allowlisted in remotePatterns gets the same
 *  treatment instead of rendering blank. */
export function shouldUnoptimizeImage(src: string): boolean {
  if (!/^https?:\/\//.test(src)) return false; // local / data: / blob:
  try { return new URL(src).hostname !== "images.unsplash.com"; }
  catch { return true; }
}

type StorageClient = {
  storage: { from: (bucket: string) => {
    createSignedUrls: (paths: string[], expiresIn: number) =>
      Promise<{ data: { signedUrl: string|null; path: string|null }[]|null }>;
  } };
};

/** Resolve display URLs for a list of storage paths / external URLs. */
export async function resolveImageUrls(
  sb: StorageClient|null, refs: string[],
): Promise<string[]> {
  const paths = refs.filter(isStoragePath);
  // No client to sign with: never expose raw private storage paths.
  if (!sb) return refs.filter(r => !isStoragePath(r));
  if (paths.length === 0) return refs;
  try {
    const { data } = await sb.storage.from("product-images")
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
    const signed = new Map((data ?? [])
      .filter(d => d.path && d.signedUrl)
      .map(d => [d.path as string, d.signedUrl as string]));
    // Drop refs that could not be signed (unpublished / RLS-denied) rather
    // than leaking the raw private path as a broken relative URL.
    return refs.flatMap(r => isStoragePath(r)
      ? (signed.has(r) ? [signed.get(r) as string] : []) : [r]);
  } catch { return refs.filter(r => !isStoragePath(r)); }
}
