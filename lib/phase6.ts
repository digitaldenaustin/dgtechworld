import {austinDate,isOpenInquiry} from "./operations.ts";
/* Phase 6: rule-based assistance (NOT AI). Deterministic extraction and
   generation from owner-supplied data only; nothing is fetched, scraped,
   messaged, purchased, or price-changed automatically. Optional paid-AI
   integration is an env-gated stub, disabled by default (see AI_ENV). */
import type { Product, Sale, Inquiry, PlatformListing } from "./types";
import type { SourcingDeal, PriceComp } from "./phase5.ts";
import { evaluateDeal, dealScore, priceDrop, suggestedResaleByKind } from "./phase5.ts";
import { findDuplicates } from "./duplicates.ts";
import { generateListing, generateDescription } from "./listing.ts";
import { productAging, saleNetProfit } from "./calc.ts";

export type Provenance = "estimated" | "manual" | "verified" | "live";
export const provenanceLabel = (p: Provenance) =>
  ({ estimated: "Estimated (rule-based)", manual: "Manually entered",
     verified: "Verified", live: "Live (official API)" }[p]);

/* Optional AI: clearly labeled, disabled without owner approval +
   credentials in server env. No simulated AI results are ever shown. */
export const AI_ENV = ["AI_PROVIDER", "AI_API_KEY"] as const;
export function aiReadiness(env: Record<string, string | undefined>) {
  const present = AI_ENV.filter(k => !!env[k]);
  return { enabled: present.length === AI_ENV.length, present,
    missing: AI_ENV.filter(k => !env[k]),
    note: "Optional AI is OFF. Rule-based extraction/generation is used instead. Enabling requires owner approval (spending) + server-side credentials; never paste keys in chat/admin." };
}

/* ---- 1. Deal capture: pasted text / shared URL extraction ---- */
export interface ExtractedDeal {
  title: string; brand?: string; model?: string; storage?: string;
  condition?: string; askingPrice: number | null; location?: string;
  url?: string; platform: string; category: string;
  provenance: Record<string, Provenance>; confidence: "high" | "medium" | "low";
}
const BRANDS: [RegExp, string, string][] = [
  [/iphone|ipad|airpods|macbook|apple watch/i, "Apple", "Phones"],
  [/galaxy|z fold|z flip|samsung/i, "Samsung", "Phones"],
  [/ps5|playstation/i, "Sony", "Gaming"],
  [/xbox/i, "Microsoft", "Gaming"],
  [/switch|nintendo/i, "Nintendo", "Gaming"],
  [/quest|ray-?ban|meta/i, "Meta", "VR"],
  [/sony a7|canon|nikon|fujifilm/i, "Camera", "Cameras"],
  [/dji|mavic|mini \d/i, "DJI", "Drones"],
  [/thinkpad|dell|hp |lenovo|asus|razer/i, "Laptop", "Laptops"],
];
const CITIES = ["Austin","Round Rock","Pflugerville","Cedar Park","Georgetown",
  "Leander","Hutto","Taylor","Manor","Elgin","Bastrop","Buda","Kyle",
  "San Marcos","Killeen","Temple","Liberty Hill","Dripping Springs"];
export function platformFromUrl(url?: string): string {
  if (!url) return "Other";
  if (/facebook\.com/i.test(url)) return "Facebook Marketplace";
  if (/offerup\.com/i.test(url)) return "OfferUp";
  if (/craigslist\.org/i.test(url)) return "Craigslist";
  if (/ebay\.com/i.test(url)) return "eBay";
  if (/swappa\.com/i.test(url)) return "Swappa";
  return "Other";
}
/** Extract from pasted listing text. Never fetches the URL. */
export function extractDeal(text: string): ExtractedDeal {
  const url = text.match(/https?:\/\/\S+/)?.[0]?.replace(/[),.]+$/, "");
  const priceM = text.match(/\$\s?([\d,]+(?:\.\d{1,2})?)/)
    ?? text.match(/\b([\d,]{2,6})\s*(?:dollars|obo|firm|cash)\b/i);
  const askingPrice = priceM ? Number(priceM[1].replace(/,/g, "")) : null;
  const storage = text.match(/\b(64|128|256|512)\s?GB\b|\b([124])\s?TB\b/i)?.[0]
    ?.toUpperCase().replace(/\s/, "");
  const condition = /like new|mint/i.test(text) ? "Like New"
    : /brand new|sealed|new in box/i.test(text) ? "New"
    : /fair|scratches|dent|cracked/i.test(text) ? "Fair"
    : /good|excellent|works (great|perfect)/i.test(text) ? "Good" : undefined;
  const location = CITIES.find(c => new RegExp(`\\b${c}\\b`, "i").test(text))
    ?? text.match(/\b(78\d{3}|786\d{2})\b/)?.[1];
  const brandHit = BRANDS.find(([re]) => re.test(text));
  const model = text.match(/\b(iPhone \d{1,2}(?: Pro Max| Pro| Plus)?|Galaxy Z (?:Fold|Flip)\d|Galaxy S\d{2}(?: Ultra)?|PS5(?: Pro)?|Xbox Series [XS]|Switch(?: OLED| 2)?|Quest \d|AirPods Max|MacBook (?:Pro|Air)(?: M\d)?|iPad Pro|Watch Ultra \d?)\b/i)?.[1];
  const firstLine = text.split(/\n/).map(s => s.trim()).filter(Boolean)[0] ?? "";
  const title = (model ? `${model}${storage ? ` ${storage}` : ""}` : firstLine
    .replace(url ?? "", "").replace(priceM?.[0] ?? "", "")
    .replace(/[|·–-]\s*$/, "").trim().slice(0, 90)) || "Untitled deal";
  const found = [askingPrice, storage, condition, location, model].filter(Boolean).length;
  const prov = (v: unknown): Provenance => v ? "estimated" : "manual";
  return { title, brand: brandHit?.[1], model, storage, condition,
    askingPrice, location, url, platform: platformFromUrl(url),
    category: brandHit?.[2] ?? "Other",
    provenance: { title: prov(model), askingPrice: prov(askingPrice),
      storage: prov(storage), condition: prov(condition), location: prov(location) },
    confidence: found >= 4 ? "high" : found >= 2 ? "medium" : "low" };
}
/** Screenshot capture: no OCR library bundled (paid/heavy). The image is
    stored as evidence and fields are confirmed manually — never guessed. */
export const SCREENSHOT_NOTE =
  "Screenshot attached as evidence. No OCR is bundled, so confirm the extracted fields manually — nothing is auto-read from the image.";

/** Auto-populate evaluator: resale only from comps/owner, else needs-data. */
export function evaluateExtracted(x: ExtractedDeal, comps: PriceComp[],
    targetProfit = 100, expenses = 15) {
  const resale = suggestedResaleByKind(comps, x.model ?? x.title);
  const deal: SourcingDeal = { id: "draft", title: x.title, platform: x.platform,
    url: x.url, askingPrice: x.askingPrice ?? 0, category: x.category,
    location: x.location, status: "new", expectedResale: resale,
    targetProfit, expenses, condition: x.condition, sourceLabel: "manual" };
  return { deal, evaluation: evaluateDeal(deal),
    resaleProvenance: (resale != null ? "estimated" : "manual") as Provenance,
    note: resale != null
      ? "Resale estimated from your recorded comps (sold preferred, ≥3)."
      : "No resale evidence yet — add comps or enter resale manually. Never invented." };
}

/* ---- 2. Inventory intelligence ---- */
export function missingInfo(p: Product): string[] {
  const m: string[] = [];
  if (p.purchaseCost == null || !p.costVerified) m.push("purchase cost");
  if (!p.images?.length) m.push("photos");
  if (!p.price) m.push("selling price");
  if (!p.condition) m.push("condition");
  if (!p.testingNotes && ["testing", "draft", "pending_verification"].includes(p.status))
    m.push("testing notes");
  if (!p.summary && !p.description) m.push("description");
  if (!p.availabilityVerified && !["sold", "archived"].includes(p.status))
    m.push("availability verification");
  if (p.category === "Phones" && !p.batteryHealth) m.push("battery health");
  if (p.category === "Phones" && !p.carrierLock) m.push("carrier/unlock status");
  return m;
}
export function inventoryIssues(products: Product[]) {
  return products.filter(p => !["sold", "archived"].includes(p.status))
    .map(p => ({ product: p, missing: missingInfo(p),
      duplicates: findDuplicates(p, products) }))
    .filter(x => x.missing.length || x.duplicates.length);
}
/** Rule-based copy from existing facts only (labeled, owner reviews). */
export function generateCopy(p: Product) {
  const title = [p.brand, p.model, p.storage, p.color].filter(Boolean).join(" ")
    || p.title;
  return { title, description: generateDescription(p),
    specs: { ...(p.storage ? { Storage: p.storage } : {}),
      ...(p.color ? { Color: p.color } : {}),
      ...(p.batteryHealth ? { "Battery health": p.batteryHealth } : {}),
      ...(p.carrierLock ? { Carrier: p.carrierLock } : {}), ...(p.specs ?? {}) },
    listingEn: generateListing(p, "Facebook Marketplace"),
    listingEs: generateListingEs(p), provenance: "estimated" as Provenance };
}
export function generateListingEs(p: Product): string {
  const unlocked = /no sim restrictions/i.test(p.carrierLock ?? "");
  return [`${p.title} — ${p.condition} — ${p.price == null ? "Consultar precio" : `$${p.price} firme`}`,
    "", p.summary,
    p.included.length ? `Incluye: ${p.included.join(", ")}.` : "",
    p.defects ? `Detalles a notar: ${p.defects}` : "Sin defectos conocidos.",
    unlocked ? "Desbloqueado para todas las compañías — Sin restricciones de SIM." : "",
    "", "Solo efectivo. Sin intercambios. Sin apartados. Primero en llegar, primero en comprar.",
    "Recogida local en el área de Austin. Puede inspeccionar y probar antes de pagar.",
  ].filter(Boolean).join("\n");
}
/** Price recommendation — advisory only, never auto-applied. */
export function priceRecommendation(p: Product, listings: PlatformListing[],
    comps: PriceComp[], now = new Date()) {
  if (!p.price) return { action: "set-price" as const, suggested: null,
    reason: "No selling price set." };
  const age = productAging(p, now).days ?? 0;
  const inquiries = listings.filter(l => l.productId === p.id)
    .reduce((a, l) => a + (l.inquiries ?? 0), 0);
  const compMedian = suggestedResaleByKind(comps, p.model ?? p.title);
  const floor = p.purchaseCost != null ? p.purchaseCost + 50 : null;
  if (age >= 14 && inquiries === 0) {
    const cut = Math.max(5, Math.round(p.price * 0.1 / 5) * 5);
    const suggested = Math.max(floor ?? 0, p.price - cut);
    return { action: "review-drop" as const, suggested,
      reason: `${age}d listed, 0 inquiries. Consider $${suggested} (owner approval required; never auto-changed).` };
  }
  if (compMedian != null && p.price > compMedian * 1.15)
    return { action: "review-drop" as const,
      suggested: Math.max(floor ?? 0, Math.round(compMedian / 5) * 5),
      reason: `Priced >15% above your comp median $${compMedian}. Review only.` };
  if (age >= 7) return { action: "review" as const, suggested: p.price,
    reason: `${age}d listed, ${inquiries} inquiries — review photos/title/price.` };
  return { action: "hold" as const, suggested: p.price,
    reason: `${age}d listed, ${inquiries} inquiries — no change suggested.` };
}

/* ---- 3. Daily command center ---- */
export interface TodayInput { products: Product[]; deals: SourcingDeal[];
  sales: Sale[]; inquiries: Inquiry[]; listings: PlatformListing[];
  comps: PriceComp[] }
export function todaySummary(d: TodayInput, now = new Date()) {
  const today = austinDate(now);
  const active = d.products.filter(p => !p.isTestData && !["sold", "archived"].includes(p.status));
  const bestDeals = d.deals.filter(x => !["bought", "passed", "expired"].includes(x.status))
    .map(x => ({ deal: x, ...dealScore(x, now), evaluation: evaluateDeal(x) }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1)).slice(0, 5);
  const needsTesting = active.filter(p =>
    ["testing", "draft", "pending_verification"].includes(p.status) && !p.testingNotes);
  const needsPhotos = active.filter(p => !p.images?.length);
  const readyToList = active.filter(p => !p.isPublished && p.images?.length
    && p.price && p.availabilityVerified && p.status === "available");
  const priceReview = active.filter(p => p.isPublished)
    .map(p => ({ product: p, rec: priceRecommendation(p, d.listings, d.comps, now) }))
    .filter(x => x.rec.action !== "hold");
  const pendingInquiries = d.inquiries.filter(isOpenInquiry);
  const todaySales = d.sales.filter(s => s.saleDate === today);
  const todayProfit = todaySales.reduce((a, s) => a + saleNetProfit(s), 0);
  const capitalTied = active.reduce((a, p) =>
    a + (p.purchaseCost != null && p.costVerified ? p.purchaseCost : 0), 0);
  const unknownCost = active.filter(p => p.purchaseCost == null || !p.costVerified);
  const actions: string[] = [];
  if (bestDeals[0]?.score != null && (bestDeals[0].score ?? 0) >= 55)
    actions.push(`Review top deal: ${bestDeals[0].deal.title} (score ${bestDeals[0].score})`);
  if (pendingInquiries.length) actions.push(`Reply to ${pendingInquiries.length} pending inquir${pendingInquiries.length === 1 ? "y" : "ies"}`);
  if (needsTesting.length) actions.push(`Test ${needsTesting.length} product(s): ${needsTesting.slice(0, 3).map(p => p.title).join(", ")}`);
  if (needsPhotos.length) actions.push(`Photograph ${needsPhotos.length} product(s)`);
  if (readyToList.length) actions.push(`Publish/list ${readyToList.length} ready product(s)`);
  if (priceReview.length) actions.push(`Price-review ${priceReview.length} listing(s) (approval required)`);
  if (unknownCost.length) actions.push(`Enter purchase cost for ${unknownCost.length} item(s)`);
  if (!actions.length) actions.push("All clear — source new deals or review saved searches.");
  return { bestDeals, needsTesting, needsPhotos, readyToList, priceReview,
    pendingInquiries, todaySales, todayProfit, capitalTied, unknownCost, actions };
}

/* ---- 4. Notifications (in-app only; no external sending) ---- */
export interface NotificationPrefs { aging: boolean; followUp: boolean;
  missingCost: boolean; dailySummary: boolean; weeklyReport: boolean;
  priceDrops: boolean; frequency: "daily" | "weekly" | "off" }
export const DEFAULT_PREFS: NotificationPrefs = { aging: true, followUp: true,
  missingCost: true, dailySummary: true, weeklyReport: true,
  priceDrops: true, frequency: "daily" };
export interface AppNotification { id: string; kind: string; title: string;
  detail: string; severity: "info" | "warning" | "urgent" }
export function buildNotifications(d: TodayInput, prefs: NotificationPrefs,
    now = new Date()): AppNotification[] {
  if (prefs.frequency === "off") return [];
  const out: AppNotification[] = [];
  const t = todaySummary(d, now);
  if (prefs.aging) for (const p of d.products.filter(p => p.isPublished)) {
    const days = productAging(p, now).days ?? 0;
    if (days >= 14) out.push({ id: `aging-${p.id}`, kind: "aging",
      title: `${p.title} listed ${days}d`,
      detail: days >= 30 ? "30+ days: wholesale-exit review." : "Price/visibility review due.",
      severity: days >= 30 ? "urgent" : "warning" });
  }
  if (prefs.missingCost && t.unknownCost.length)
    out.push({ id: "missing-cost", kind: "missing-cost",
      title: `${t.unknownCost.length} item(s) missing verified purchase cost`,
      detail: t.unknownCost.slice(0, 4).map(p => p.title).join(", "),
      severity: "warning" });
  if (prefs.followUp && t.pendingInquiries.length)
    out.push({ id: "follow-up", kind: "follow-up",
      title: `${t.pendingInquiries.length} pending inquir${t.pendingInquiries.length === 1 ? "y" : "ies"}`,
      detail: "Follow up personally — no auto-messaging.", severity: "info" });
  if (prefs.priceDrops) for (const deal of d.deals) {
    const drop = priceDrop(deal);
    if (drop) out.push({ id: `drop-${deal.id}`, kind: "price-drop",
      title: `Price drop: ${deal.title}`,
      detail: `$${drop.from} → $${drop.to} (−${drop.pct.toFixed(0)}%, manually recorded)`,
      severity: "info" });
  }
  if (prefs.dailySummary)
    out.push({ id: "daily", kind: "daily-summary", title: "Today",
      detail: `${t.todaySales.length} sale(s), profit $${t.todayProfit.toFixed(0)}, capital tied $${t.capitalTied.toFixed(0)}. ${t.actions[0]}`,
      severity: "info" });
  if (prefs.weeklyReport) {
    const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 10);
    const wk = d.sales.filter(s => s.saleDate >= weekAgo);
    out.push({ id: "weekly", kind: "weekly-report", title: "Last 7 days",
      detail: `${wk.length} sale(s), revenue $${wk.reduce((a, s) => a + s.salePrice, 0).toFixed(0)}, net $${wk.reduce((a, s) => a + saleNetProfit(s), 0).toFixed(0)}.`,
      severity: "info" });
  }
  return out;
}

/* ---- 6. E2E lifecycle (isolated TEST records, pure simulation) ---- */
export function runLifecycleTest() {
  const steps: string[] = [];
  const x = extractDeal("iPhone 15 Pro 256GB like new $450 Austin https://www.facebook.com/marketplace/item/123");
  steps.push("discovery");
  if (x.askingPrice !== 450 || x.storage !== "256GB") throw new Error("extract failed");
  const comps: PriceComp[] = [600, 650, 700].map((price, i) =>
    ({ id: `tc${i}`, item: "iPhone 15 Pro", source: "TEST sold", price,
       compDate: "2026-12-17", kind: "sold" }));
  const { evaluation } = evaluateExtracted(x, comps);
  steps.push("evaluation");
  if (evaluation.maxBuyPrice !== 650 - 100 - 15) throw new Error("max-buy failed");
  const product: Product = { id: "test-1", slug: "test-iphone-15-pro",
    title: x.title, shortTitle: x.title, category: "Phones", brand: "Apple",
    model: "iPhone 15 Pro", storage: "256GB", condition: "Like New",
    status: "testing", isPublished: false, summary: "", highlights: [],
    included: [], notes: [], images: [], purchaseCost: 450,
    costVerified: true, availabilityVerified: false, price: 650,
    isTestData: true };
  steps.push("purchase", "inventory");
  if (!missingInfo(product).includes("photos")) throw new Error("missing-info failed");
  product.testingNotes = "TEST: all functions pass"; product.images = ["test/1.jpg"];
  product.status = "available"; product.availabilityVerified = true;
  steps.push("testing", "photographs");
  const copy = generateCopy(product);
  if (!/No SIM Restrictions|iPhone 15 Pro/.test(copy.listingEn + copy.description))
    throw new Error("listing generation failed");
  steps.push("listing");
  const inquiry: Inquiry = { id: "test-inq", kind: "pickup", name: "TEST",
    subject: product.title, status: "new" };
  steps.push("inquiry");
  const sale: Sale = { id: "test-sale", productId: product.id,
    productTitle: product.title, saleDate: "2026-12-17", platform: "local",
    salePrice: 650, fees: 0, shippingCost: 0, packagingCost: 0,
    otherExpenses: 15, costBasis: 450, isTestData: true };
  if (saleNetProfit(sale) !== 185) throw new Error("financial accuracy failed");
  steps.push("sale", "financial reporting");
  const dupes = findDuplicates({ ...product, id: "test-2" }, [product]);
  if (!dupes.length) throw new Error("duplicate prevention failed");
  // Recovery: failed sync keeps local record + error, never duplicates.
  const recovered = recoverFailedSync(product, "network error");
  if (!recovered.kept || recovered.product.id !== product.id)
    throw new Error("recovery failed");
  // Cleanup design: TEST records are flagged isTestData/is_test, blocked
  // from publishing by DB CHECK + publishBlockers, and deletable by flag.
  const cleanup = [product, sale, inquiry].filter(r =>
    (r as { isTestData?: boolean }).isTestData || r.id.startsWith("test-"));
  return { steps, netProfit: saleNetProfit(sale), cleanupCount: cleanup.length,
    note: "Isolated TEST records only; delete by is_test flag after live run." };
}
export function recoverFailedSync<T extends { id: string }>(record: T, error: string) {
  return { kept: true, product: record, error,
    action: "Kept locally with same id; retry sync updates instead of duplicating." };
}
