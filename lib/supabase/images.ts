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
  if (!sb || paths.length === 0) return refs;
  try {
    const { data } = await sb.storage.from("product-images")
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
    const signed = new Map((data ?? [])
      .filter(d => d.path && d.signedUrl)
      .map(d => [d.path as string, d.signedUrl as string]));
    return refs.map(r => signed.get(r) ?? r);
  } catch { return refs; }
}
