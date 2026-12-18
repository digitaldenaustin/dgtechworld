import type { Product } from "./types";
import { formatPrice } from "./format";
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
    "Local pickup in North Austin (78728/78660 area). Inspect and test before paying.",
    platform === "Website" ? "Shop: dgtechworld.com" :
      "Message with a pickup time — availability/lowest-price messages may not get a reply.",
  ];
  return lines.filter(Boolean).join("\n");
}
export const PLATFORMS = ["Facebook Marketplace","OfferUp","Craigslist","Website","Instagram","eBay","Swappa"];
