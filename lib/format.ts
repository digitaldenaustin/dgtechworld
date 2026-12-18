export function formatPrice(price: number | null) {
  return price === null ? "Contact for price"
    : new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(price);
}
export function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80);
}

const STATUS_LABELS: Record<string,string> = {
  draft:"Draft", pending_verification:"Pending Verification", available:"Available",
  pending:"Sale Pending", sold:"Sold", reserved:"Reserved", testing:"Testing",
  repair:"In Repair", parts_only:"Parts Only", not_listed:"Not Listed", archived:"Archived",
};
export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
}
const SOURCE_LABELS: Record<string,string> = {
  facebook_marketplace:"Facebook Marketplace", offerup:"OfferUp", ebay:"eBay",
  direct_purchase:"Direct Purchase", website:"Website", other:"Other",
};
export function sourceLabel(source?: string|null) {
  if (!source) return "";
  return SOURCE_LABELS[source] ?? source;
}
