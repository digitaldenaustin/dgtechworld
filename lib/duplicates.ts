import type { Product } from "./types";
const norm = (s?: string) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
/** Duplicate warnings for a candidate product against existing inventory.
 *  Slug/serial/IMEI are hard duplicates (DB unique); title+storage is soft. */
export function findDuplicates(candidate: Product, existing: Product[]): string[] {
  const warnings: string[] = [];
  for (const p of existing) {
    if (p.id === candidate.id || p.status === "archived") continue;
    if (candidate.slug && p.slug === candidate.slug)
      warnings.push(`Slug "${candidate.slug}" already used by "${p.title}".`);
    if (candidate.serialImeiPrivate && p.serialImeiPrivate
        && norm(candidate.serialImeiPrivate) === norm(p.serialImeiPrivate))
      warnings.push(`Serial/IMEI already recorded on "${p.title}".`);
    else if (norm(candidate.title) && norm(candidate.title) === norm(p.title)
        && norm(candidate.storage) === norm(p.storage))
      warnings.push(`Possible duplicate: "${p.title}"${p.storage ? ` ${p.storage}` : ""} already in inventory (${p.status}).`);
  }
  return [...new Set(warnings)];
}
