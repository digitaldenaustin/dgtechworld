import type { Product } from "./types";
import { formatPrice } from "./format.ts";
import { PICKUP_NOTE, SERVICE_PHRASE_WITH_RADIUS } from "./brand.ts";
export function generateListing(p: Product, platform: string): string {
  const unlocked = /no sim restrictions/i.test(p.carrierLock ?? "");
  const lines = [
    `${p.title} — ${p.condition} — ${p.price==null?"Contact for price":formatPrice(p.price)+" firm"}`,
    "",
    p.summary,
    p.testingNotes ? `Testing: ${p.testingNotes}` : "",
    p.batteryHealth ? `Battery health: ${p.batteryHealth}` : "",
    p.included.length ? `Includes: ${p.included.join(", ")}.` : "",
    p.defects ? `Defects / please note: ${p.defects}` : "No known defects.",
    unlocked ? "Factory unlocked for all carriers — No SIM Restrictions." : "",
    unlocked ? "Desbloqueado para todas las compañías — Sin restricciones de SIM." : "",
    "",
    "Cash only. No trades. No holds. First come, first served.",
    `${PICKUP_NOTE} ${SERVICE_PHRASE_WITH_RADIUS} Inspect and test before paying.`,
    platform === "Website" ? "Shop: dgtechworld.com" :
      "Message with a pickup time — availability/lowest-price messages may not get a reply.",
  ];
  return lines.filter(Boolean).join("\n");
}
/* Instagram deferred by owner: hidden from new listing generation. */
export const PLATFORMS = ["Facebook Marketplace","OfferUp","Craigslist","Website","eBay","Swappa"];

/** Auto-generate the public summary/description from the Add Product fields,
 *  so the owner rarely has to write copy from scratch on the phone. Only
 *  facts entered in the form are used; nothing is invented. */
export function generateDescription(p: Product): string {
  const bits: string[] = [];
  const name = [p.brand, p.model].filter(Boolean).join(" ") || p.title;
  bits.push(`${name}${p.storage ? ` ${p.storage}` : ""}${p.color ? ` in ${p.color}` : ""} — ${p.condition} condition.`);
  const specBits = Object.entries(p.specs ?? {})
    .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  if (specBits.length) bits.push(specBits.join(" · ") + ".");
  if (p.batteryHealth) bits.push(`Battery health ${p.batteryHealth}.`);
  if (/no sim restrictions/i.test(p.carrierLock ?? ""))
    bits.push("Factory unlocked for all carriers — No SIM Restrictions.");
  else if (p.carrierLock) bits.push(`Carrier: ${p.carrierLock}.`);
  if (p.testingNotes) bits.push(`Tested: ${p.testingNotes}`);
  if (p.included.length) bits.push(`Includes: ${p.included.join(", ")}.`);
  if (p.boxIncluded) bits.push("Original box included.");
  if (p.defects) bits.push(`Please note: ${p.defects}`);
  bits.push(`Inspect and test before paying. Cash only. ${PICKUP_NOTE}`);
  return bits.join(" ");
}
