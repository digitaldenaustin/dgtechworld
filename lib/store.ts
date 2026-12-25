"use client";
import { useEffect, useState } from "react";
import type { Product, Sale, Expense, Customer, AdSpend, Purchase, PlatformListing, MarketingCampaign, Inquiry } from "./types";
import type { DeviceRequest } from "./phase4";
import type { SavedSearch, SourcingDeal, PriceComp } from "./phase5";
import { DEFAULT_PREFS, type NotificationPrefs } from "./phase6";
import { seedProducts } from "./seed";
import { createClient, supabaseConfigured } from "./supabase/client";
import { resolveImageUrls, isStoragePath } from "./supabase/images";

export interface AdminData { products: Product[]; sales: Sale[]; expenses: Expense[];
  customers: Customer[]; ads: AdSpend[]; purchases: Purchase[]; listings: PlatformListing[];
  campaigns: MarketingCampaign[]; requests: DeviceRequest[]; inquiries: Inquiry[];
  searches: SavedSearch[]; deals: SourcingDeal[]; comps: PriceComp[];
  prefs: NotificationPrefs; prefsId?: string }
const KEY = "digital-den-os-v1";
export const emptyData = (): AdminData => ({ products: seedProducts, sales: [],
  expenses: [], customers: [], ads: [], purchases: [], listings: [],
  campaigns: [], requests: [], inquiries: [], searches: [], deals: [], comps: [],
  prefs: DEFAULT_PREFS });

export function loadLocal(): AdminData {
  try { const raw = localStorage.getItem(KEY);
    if (raw) return { ...emptyData(), ...JSON.parse(raw) }; } catch {}
  return emptyData();
}
export function saveLocal(d: AdminData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
}
export const uid = () => Math.random().toString(36).slice(2,10) + Date.now().toString(36);
export const isUuid = (v?: string|null) =>
  !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** Money: UI/types use dollars; the database stores integer CENTS.
 *  Authoritative columns (clean schema, migration 202612170003):
 *  products.price_cents / compare_at_price_cents / cost_cents, quantity,
 *  carrier+unlocked, imei/serial_number, included text[],
 *  product_images.storage_path. One column per attribute, no duplicates. */
export const dollarsToCents = (dollars: number|null|undefined): number|null =>
  dollars == null || Number.isNaN(dollars) ? null : Math.round(dollars * 100);
export const centsToDollars = (cents: unknown): number|null =>
  cents == null ? null : Number(cents) / 100;

/** Admin data hook. Supabase is source of truth when configured (admin RLS via
 *  admin_allowlist); otherwise localStorage labeled dev-only in the UI. */
export function useAdminData() {
  const [data, setData] = useState<AdminData>(emptyData);
  const [ready, setReady] = useState(false);
  const [source, setSource] = useState<"supabase"|"local">("local");
  const [error, setError] = useState("");
  useEffect(() => { (async () => {
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        const [products, sales, purchases, expenses, customers, ads, listings, campaigns, requests, sells, pickups, searches, deals, comps, prefs] =
          await Promise.all([
            sb.from("products")
              .select("*, product_images(storage_path, alt_text, sort_order, is_primary)")
              .order("created_at", { ascending: false }),
            sb.from("sales").select("*").order("sold_at", { ascending: false }),
            sb.from("purchases").select("*").order("purchased_at", { ascending: false }),
            sb.from("expenses").select("*").order("expense_date", { ascending: false }),
            sb.from("customers").select("*").order("created_at", { ascending: false }),
            sb.from("ad_spend").select("*").order("spend_date", { ascending: false }),
            sb.from("listings").select("*").order("created_at", { ascending: false }),
            sb.from("marketing_campaigns").select("*").order("created_at", { ascending: false }),
            sb.from("device_requests").select("*").order("created_at", { ascending: false }),
            sb.from("sell_submissions").select("*").order("created_at", { ascending: false }),
            sb.from("pickup_requests").select("*").order("created_at", { ascending: false }),
            sb.from("saved_searches").select("*").order("created_at", { ascending: false }),
            sb.from("sourcing_deals").select("*").order("created_at", { ascending: false }),
            sb.from("price_comps").select("*").order("comp_date", { ascending: false }),
            sb.from("notification_prefs").select("*").limit(1),
          ]);
        if (!products.error && products.data) {
          setSource("supabase");
          const mapped = products.data.map(rowToProduct);
          // Private bucket: swap storage paths for 1-hour signed display URLs
          await Promise.all(mapped.map(async p => {
            p.images = await resolveImageUrls(sb, p.imagePaths ?? p.images);
          }));
          setData({
            products: mapped,
            sales: (sales.data ?? []).map(rowToSale),
            purchases: (purchases.data ?? []).map(rowToPurchase),
            expenses: (expenses.data ?? []).map(rowToExpense),
            customers: (customers.data ?? []).map(rowToCustomer),
            ads: (ads.data ?? []).map(rowToAdSpend),
            listings: (listings.data ?? []).map(rowToListing),
            campaigns: (campaigns.data ?? []).map(rowToCampaign),
            requests: (requests.data ?? []).map(rowToRequest),
            searches: (searches.data ?? []).map(rowToSearch),
            deals: (deals.data ?? []).map(rowToDeal),
            comps: (comps.data ?? []).map(rowToComp),
            prefs: prefs.data?.[0] ? rowToPrefs(prefs.data[0]) : DEFAULT_PREFS,
            prefsId: prefs.data?.[0] ? String(prefs.data[0].id) : undefined,
            inquiries: [...(sells.data ?? []).map(rowToSellInquiry),
              ...(pickups.data ?? []).map(rowToPickupInquiry)]
              .sort((a,b)=>(b.createdAt??"").localeCompare(a.createdAt??"")),
          });
          const errs = [sales, purchases, expenses, customers, ads, listings, campaigns, requests, sells, pickups, searches, deals, comps, prefs]
            .filter(r => r.error).map(r => r.error!.message);
          if (errs.length) setError(`Some modules failed to load: ${errs.join("; ")}`);
          setReady(true); return;
        }
        if (products.error)
          setError(`Supabase read failed (${products.error.message}); showing local dev data.`);
      }
    }
    if(supabaseConfigured()){setError("Live records unavailable");setReady(true);return;}
    setData(loadLocal()); setReady(true);
  })(); }, []);
  const update = (next: AdminData) => { setData(next); if (source==="local") saveLocal(next); };
  return { data, update, ready, source, error };
}

// ---------------------------------------------------------------------------
// Row <-> UI mapping (cents <-> dollars happens here and nowhere else)
// ---------------------------------------------------------------------------
type Row = Record<string, unknown>;
const str = (v: unknown) => (v as string) ?? undefined;
const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String)
  : typeof v === "string" && v ? v.split(",").map(x=>x.trim()).filter(Boolean) : [];
const dateOnly = (v: unknown) => v ? String(v).slice(0,10) : undefined;

export function rowToProduct(r: Row): Product {
  const imgs = Array.isArray(r.product_images)
    ? [...(r.product_images as Row[])].sort((a, b) =>
        Number(b.is_primary ?? 0) - Number(a.is_primary ?? 0) ||
        Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
        .map(i => String(i.storage_path || "")).filter(Boolean)
    : [];
  const priceCents = r.price_cents == null ? null : Number(r.price_cents);
  return { id:String(r.id), slug:String(r.slug), title:String(r.title),
    shortTitle:String(r.short_title ?? r.title), category:String(r.category),
    brand:String(r.brand ?? ""), model:str(r.model), storage:str(r.storage),
    color:str(r.color), condition:String(r.condition),
    status:r.status as Product["status"], isPublished:Boolean(r.is_published ?? (r.published_at != null)),
    summary:String(r.summary ?? ""), description:str(r.description),
    specs:(r.specs as Record<string,string>) ?? {},
    highlights:(r.highlights as string[]) ?? [],
    included:list(r.included), notes:(r.notes as string[]) ?? [],
    defects:str(r.defects), testingNotes:str(r.testing_notes),
    batteryHealth:str(r.battery_health),
    carrierLock: r.unlocked ? "Factory unlocked — No SIM Restrictions" : str(r.carrier),
    activationLock:str(r.activation_lock), accessories:str(r.accessories),
    boxIncluded:(r.box_included as boolean) ?? undefined,
    serialImeiPrivate:str(r.imei) ?? str(r.serial_number),
    purchaseDate:dateOnly(r.purchase_date),
    purchaseCost:centsToDollars(r.cost_cents),
    purchaseSource:str(r.purchase_source), supplier:str(r.supplier),
    repairCost:centsToDollars(r.repair_cost_cents) ?? 0,
    accessoriesCost:centsToDollars(r.accessories_cost_cents) ?? 0,
    transportCost:centsToDollars(r.transport_cost_cents) ?? 0,
    advertisingCost:centsToDollars(r.advertising_cost_cents) ?? 0,
    expectedPrice:centsToDollars(r.expected_price_cents),
    minimumPrice:centsToDollars(r.minimum_price_cents),
    // price_cents null/0 = "contact for price"
    price: priceCents == null || priceCents === 0 ? null : priceCents / 100,
    compareAtPrice:centsToDollars(r.compare_at_price_cents),
    stock:r.quantity == null ? 1 : Number(r.quantity), featured:Boolean(r.featured),
    listingDate:dateOnly(r.listing_date), soldDate:dateOnly(r.sold_date),
    privateNotes:str(r.private_notes), images:imgs, imagePaths:imgs,
    isTestData:Boolean(r.is_test), createdAt:str(r.created_at),
    source:str(r.source), originalListingDate:dateOnly(r.original_listing_date),
    externalListingUrl:str(r.external_listing_url),
    costVerified:Boolean(r.cost_verified),
    availabilityVerified:Boolean(r.availability_verified) };
}

/** Reasons a product must not go live yet (empty = publishable). */
export function publishBlockers(p: Product): string[] {
  const b: string[] = [];
  if (p.isTestData) b.push("test item");
  if (p.status === "pending_verification" && !p.availabilityVerified) b.push("pending verification");
  if (!p.availabilityVerified) b.push("availability not verified");
  // Unknown purchase cost no longer blocks dev-storefront publication once
  // customer-facing details are verified; it is flagged financially
  // incomplete (see financialIncomplete) and excluded from profit totals.
  if (!["available","pending"].includes(p.status) && !(p.status==="pending_verification" && p.availabilityVerified)) b.push(`status is ${p.status}`);
  if (!p.price || p.price <= 0) b.push("no selling price");
  if (!p.images?.length) b.push("no exact-item photo");
  return b;
}
/** True when purchase cost is unknown/unverified: publishable, but profit
 *  must never be shown as $0 or counted in confirmed totals. */
export const financialIncomplete = (p: Product) =>
  p.purchaseCost == null || !p.costVerified;
export function productToRow(p: Product) {
  return { slug:p.slug, title:p.title, short_title:p.shortTitle || null,
    category:p.category, brand:p.brand || null, model:p.model || null,
    storage:p.storage || null, color:p.color || null, condition:p.condition,
    status:p.status,
    // TEST records can never publish (DB CHECK enforces this too)
    is_published:p.isPublished && publishBlockers(p).length === 0,
    is_test:Boolean(p.isTestData), summary:p.summary,
    description:p.description || null, specs:p.specs ?? {},
    highlights:p.highlights, included:p.included, notes:p.notes,
    accessories:p.accessories || null,
    defects:p.defects || null, testing_notes:p.testingNotes || null,
    battery_health:p.batteryHealth || null,
    carrier:p.carrierLock || null,
    unlocked:/no sim restrictions|factory unlocked/i.test(p.carrierLock ?? ""),
    activation_lock:p.activationLock || null,
    box_included:p.boxIncluded ?? null,
    // IMEI (14-17 digits) vs serial number: separate private columns
    imei:/^\d{14,17}$/.test(p.serialImeiPrivate ?? "") ? p.serialImeiPrivate : null,
    serial_number:p.serialImeiPrivate && !/^\d{14,17}$/.test(p.serialImeiPrivate)
      ? p.serialImeiPrivate : null,
    purchase_date:p.purchaseDate || null,
    cost_cents:dollarsToCents(p.purchaseCost),
    purchase_source:p.purchaseSource || null, supplier:p.supplier || null,
    repair_cost_cents:dollarsToCents(p.repairCost) ?? 0,
    accessories_cost_cents:dollarsToCents(p.accessoriesCost) ?? 0,
    transport_cost_cents:dollarsToCents(p.transportCost) ?? 0,
    advertising_cost_cents:dollarsToCents(p.advertisingCost) ?? 0,
    expected_price_cents:dollarsToCents(p.expectedPrice),
    minimum_price_cents:dollarsToCents(p.minimumPrice),
    price_cents:dollarsToCents(p.price),  // null = contact for price
    compare_at_price_cents:dollarsToCents(p.compareAtPrice),
    quantity:p.stock ?? 1,
    published_at:p.isPublished && publishBlockers(p).length === 0 ? new Date().toISOString() : null, featured:p.featured ?? false,
    listing_date:p.listingDate || null, sold_date:p.soldDate || null,
    private_notes:p.privateNotes || null,
    source:p.source || null,
    original_listing_date:p.originalListingDate || null,
    external_listing_url:p.externalListingUrl || null,
    cost_verified:Boolean(p.costVerified),
    availability_verified:Boolean(p.availabilityVerified) };
}

export function rowToSale(r: Row): Sale {
  return { id:String(r.id), productId:str(r.product_id),
    productTitle:String(r.product_title ?? "Sale"),
    customerName:str(r.customer_name), saleDate:dateOnly(r.sold_at) ?? "",
    platform:String(r.channel ?? "local"),
    salePrice:centsToDollars(r.sale_price_cents) ?? 0,
    fees:centsToDollars(r.fees_cents) ?? 0,
    shippingCost:centsToDollars(r.shipping_cents) ?? 0,
    packagingCost:centsToDollars(r.packaging_cents) ?? 0,
    tax:centsToDollars(r.tax_cents) ?? 0,
    otherExpenses:centsToDollars(r.other_expenses_cents) ?? 0,
    costBasis:centsToDollars(r.cost_cents) ?? 0, notes:str(r.notes) };
}
export function saleToRow(s: Sale) {
  return { product_id:isUuid(s.productId) ? s.productId : null,
    product_title:s.productTitle || null, customer_name:s.customerName || null,
    sold_at:s.saleDate, channel:s.platform,
    sale_price_cents:dollarsToCents(s.salePrice) ?? 0,
    fees_cents:dollarsToCents(s.fees) ?? 0,
    shipping_cents:dollarsToCents(s.shippingCost) ?? 0,
    packaging_cents:dollarsToCents(s.packagingCost) ?? 0,
    tax_cents:dollarsToCents(s.tax) ?? 0,
    other_expenses_cents:dollarsToCents(s.otherExpenses) ?? 0,
    cost_cents:dollarsToCents(s.costBasis) ?? 0,
    notes:s.notes || null };
}

export function rowToPurchase(r: Row): Purchase {
  return { id:String(r.id), productId:str(r.product_id),
    productTitle:String(r.product_title ?? "Purchase"),
    date:dateOnly(r.purchased_at) ?? "", cost:centsToDollars(r.total_cost_cents) ?? 0,
    source:str(r.source), supplier:str(r.supplier), notes:str(r.notes) };
}
export function purchaseToRow(p: Purchase) {
  return { product_id:isUuid(p.productId) ? p.productId : null,
    product_title:p.productTitle || null, purchased_at:p.date,
    total_cost_cents:dollarsToCents(p.cost) ?? 0, source:p.source || null,
    supplier:p.supplier || null, notes:p.notes || null };
}

export function rowToExpense(r: Row): Expense {
  return { id:String(r.id), date:String(r.expense_date),
    category:String(r.category), vendor:str(r.vendor),
    amount:centsToDollars(r.amount_cents) ?? 0,
    productId:str(r.product_id), saleId:str(r.sale_id), notes:str(r.notes) };
}
export function expenseToRow(e: Expense) {
  return { expense_date:e.date, category:e.category, vendor:e.vendor || null,
    amount_cents:dollarsToCents(e.amount) ?? 0,
    product_id:isUuid(e.productId) ? e.productId : null,
    sale_id:isUuid(e.saleId) ? e.saleId : null, notes:e.notes || null };
}

export function rowToCustomer(r: Row): Customer {
  return { id:String(r.id), name:String(r.name),
    contactPreference:r.email ? "email" : r.phone ? "phone" : undefined,
    contactValue:str(r.email) ?? str(r.phone), interests:str(r.interests),
    consent:Boolean(r.consent), referralSource:str(r.source),
    status:String(r.status ?? "new_inquiry"), notes:str(r.notes) };
}
export function customerToRow(c: Customer) {
  const isEmail = /@/.test(c.contactValue ?? "");
  return { name:c.name,
    email:isEmail ? c.contactValue : null,
    phone:!isEmail && c.contactValue ? c.contactValue : null,
    interests:c.interests || null,
    consent:c.consent, source:c.referralSource || null,
    status:c.status || "new_inquiry", notes:c.notes || null };
}

export function rowToAdSpend(r: Row): AdSpend {
  return { id:String(r.id), date:String(r.spend_date),
    platform:String(r.channel ?? ""), campaign:str(r.campaign),
    amount:centsToDollars(r.amount_cents) ?? 0,
    impressions:r.impressions == null ? undefined : Number(r.impressions),
    clicks:r.clicks == null ? undefined : Number(r.clicks),
    messages:r.messages == null ? undefined : Number(r.messages),
    qualifiedInquiries:r.qualified_inquiries == null ? undefined : Number(r.qualified_inquiries),
    salesAttributed:r.sales_attributed == null ? undefined : Number(r.sales_attributed),
    revenueAttributed:centsToDollars(r.revenue_attributed_cents) ?? undefined,
    notes:str(r.notes) };
}
export function adSpendToRow(a: AdSpend) {
  return { spend_date:a.date, channel:a.platform, campaign:a.campaign || null,
    amount_cents:dollarsToCents(a.amount) ?? 0,
    impressions:a.impressions ?? null, clicks:a.clicks ?? null,
    messages:a.messages ?? null,
    qualified_inquiries:a.qualifiedInquiries ?? null,
    sales_attributed:a.salesAttributed ?? null,
    revenue_attributed_cents:dollarsToCents(a.revenueAttributed),
    notes:a.notes || null };
}

// ---------------------------------------------------------------------------
// Supabase sync helpers. Each returns { error, id } — id is the database uuid
// to adopt locally so later edits update instead of duplicating. When
// Supabase is not configured they are no-ops (local dev mode).
// ---------------------------------------------------------------------------
export interface SyncResult { error: string|null; id?: string }
const ok = (id?: string): SyncResult => ({ error: null, id });

type SyncTable = "products"|"sales"|"purchases"|"expenses"|"customers"|"ad_spend"|"listings"|"marketing_campaigns"|"device_requests"|"saved_searches"|"sourcing_deals"|"price_comps"|"notification_prefs"|"pickup_requests"|"sell_submissions";
async function syncRow(table: SyncTable, id: string, row: Row): Promise<SyncResult> {
  if (!supabaseConfigured()) return ok();
  const sb = createClient(); if (!sb) return ok();
  // Row shapes are built by the *ToRow mappers above, typed against
  // lib/database.types.ts; the generic table union needs a cast here.
  const q = sb.from(table) as unknown as {
    update: (r: Row) => { eq: (c: string, v: string) =>
      Promise<{ error: { message: string }|null }> };
    insert: (r: Row) => { select: (c: string) => { single: () =>
      Promise<{ data: { id: string }|null;
                error: { message: string }|null }> } };
  };
  if (isUuid(id)) {
    const { error } = await q.update(row).eq("id", id);
    return error ? { error: error.message } : ok(id);
  }
  const { data, error } = await q.insert(row).select("id").single();
  return error ? { error: error.message } : ok(String(data!.id));
}

export async function deleteRow(table: SyncTable, id: string): Promise<string|null> {
  if (!supabaseConfigured() || !isUuid(id)) return null;
  const sb = createClient(); if (!sb) return null;
  const { error } = await sb.from(table).delete().eq("id", id);
  return error ? error.message : null;
}

/** Persist one product + its image rows (product_images.storage_path is authoritative;
 *  only http(s) URLs are stored — local data-URL previews stay local). */
export async function syncProduct(p: Product): Promise<SyncResult> {
  const res = await syncRow("products", p.id, productToRow(p));
  if (res.error || !res.id || !supabaseConfigured()) return res;
  const sb = createClient(); if (!sb) return res;
  // Authoritative refs: storage paths or external URLs. Never persist
  // signed URLs (they expire) or local data-URL previews.
  const urls = (p.imagePaths?.length ? p.imagePaths : p.images)
    .filter(u => isStoragePath(u) || (/^https?:\/\//.test(u)
      && !u.includes("/storage/v1/object/sign/")));
  const { error: delErr } = await sb.from("product_images")
    .delete().eq("product_id", res.id);
  if (delErr) return { error: delErr.message, id: res.id };
  if (urls.length) {
    const { error } = await sb.from("product_images").insert(
      urls.map((url, i) => ({ product_id: res.id!, storage_path: url, alt_text: p.title,
        sort_order: i, is_primary: i === 0 })));
    if (error) return { error: error.message, id: res.id };
  }
  return res;
}

export const syncSaleRecord = (s: Sale) => syncRow("sales", s.id, saleToRow(s));
export const syncPurchase = (p: Purchase) => syncRow("purchases", p.id, purchaseToRow(p));
export const syncExpense = (e: Expense) => syncRow("expenses", e.id, expenseToRow(e));
export const syncCustomer = (c: Customer) => syncRow("customers", c.id, customerToRow(c));
export function rowToListing(r: Row): PlatformListing {
  return { id:String(r.id), productId:String(r.product_id), channel:String(r.channel),
    url:str(r.url), listPrice:centsToDollars(r.list_price_cents), status:String(r.status??"draft"),
    listedDate:dateOnly(r.listed_date), views:r.views==null?undefined:Number(r.views),
    inquiries:r.inquiries==null?undefined:Number(r.inquiries),
    saves:r.saves==null?undefined:Number(r.saves),
    promoUntil:dateOnly(r.promo_until), soldDate:dateOnly(r.sold_date), notes:str(r.notes) };
}
export function listingToRow(l: PlatformListing) {
  return { product_id:l.productId, channel:l.channel, url:l.url||null,
    list_price_cents:dollarsToCents(l.listPrice), status:l.status,
    listed_date:l.listedDate||null, views:l.views??0, saves:l.saves??0, inquiries:l.inquiries??0,
    promo_until:l.promoUntil||null, sold_date:l.soldDate||null, notes:l.notes||null };
}
export const syncListing = (l: PlatformListing) => syncRow("listings", l.id, listingToRow(l));
export const syncAdSpend = (a: AdSpend) => syncRow("ad_spend", a.id, adSpendToRow(a));

/** Record a completed sale and take the product off the storefront
 *  (status=sold, is_published=false) so availability syncs everywhere. */
export async function syncSale(s: Sale, p?: Product): Promise<SyncResult> {
  if(!p)return syncSaleRecord(s);
  if(!Number.isFinite(s.salePrice)||s.salePrice<=0)return {error:"Enter a positive sale price."};
  if(!supabaseConfigured())return ok(s.id);
  const sb=createClient();
  if(!sb||!isUuid(p.id)||s.productId!==p.id)return {error:"Reload the saved product before selling."};
  try{
    const {data,error}=await sb.rpc("record_inventory_sale",{
      entry:saleToRow(s),purchase:dollarsToCents(p.purchaseCost)??null
    });
    if(error||!data)return {error:error?.message??"Missing sale receipt."};
    return ok(data);
  } catch {return {error:"Connection lost. Refresh before retrying."};}
}

export function rowToCampaign(r: Row): MarketingCampaign {
  return { id:String(r.id), name:String(r.name), platform:String(r.platform),
    objective:str(r.objective), status:String(r.status??"planned"),
    startDate:dateOnly(r.start_date), endDate:dateOnly(r.end_date),
    plannedBudget:centsToDollars(r.planned_budget_cents)??0, notes:str(r.notes) };
}
export const campaignToRow=(c:MarketingCampaign)=>({ name:c.name, platform:c.platform,
  objective:c.objective||null, status:c.status, start_date:c.startDate||null,
  end_date:c.endDate||null, planned_budget_cents:dollarsToCents(c.plannedBudget)??0,
  notes:c.notes||null });
export const syncCampaign=(c:MarketingCampaign)=>syncRow("marketing_campaigns",c.id,campaignToRow(c));
export function rowToRequest(r: Row): DeviceRequest {
  return { id:String(r.id), customerName:String(r.customer_name), contact:str(r.contact),
    wanted:String(r.wanted), category:str(r.category),
    maxPrice:centsToDollars(r.max_price_cents), consent:Boolean(r.consent),
    notifyRestock:Boolean(r.notify_restock), notifyPriceDrop:Boolean(r.notify_price_drop),
    status:String(r.status??"open"), notes:str(r.notes), createdAt:str(r.created_at) };
}
export const requestToRow=(r:DeviceRequest)=>({ customer_name:r.customerName,
  contact:r.contact||null, wanted:r.wanted, category:r.category||null,
  max_price_cents:dollarsToCents(r.maxPrice), consent:r.consent,
  notify_restock:r.notifyRestock, notify_price_drop:r.notifyPriceDrop,
  status:r.status, notes:r.notes||null });
export const syncRequest=(r:DeviceRequest)=>syncRow("device_requests",r.id,requestToRow(r));
export function rowToSellInquiry(r: Row): Inquiry {
  return { id:String(r.id), kind:"sell", name:String(r.customer_name),
    email:str(r.customer_email), phone:str(r.customer_phone),
    subject:`Sell: ${r.brand??""} ${r.model??""} (${r.device_type??""})`.trim(),
    message:[r.asking_price_cents!=null?"Asking $"+(Number(r.asking_price_cents)/100).toFixed(2):null,
      r.storage,r.carrier,r.condition,r.defects,r.included_accessories,r.details].filter(Boolean).join(" · "),
    status:String(r.status??"new"), createdAt:str(r.created_at),photos:Array.isArray(r.photo_urls)?r.photo_urls.map(String):[] };
}
export function rowToPickupInquiry(r: Row): Inquiry {
  return { id:String(r.id), kind:"pickup", name:String(r.customer_name),
    email:str(r.customer_email), phone:str(r.customer_phone),
    subject:"Pickup / product inquiry",
    message:[r.preferred_time,r.message].filter(Boolean).join(" · "),
    status:String(r.status??"new"), createdAt:str(r.created_at),photos:Array.isArray(r.photo_urls)?r.photo_urls.map(String):[] };
}

export function rowToSearch(r: Row): SavedSearch {
  return { id:String(r.id), name:String(r.name), platform:String(r.platform),
    category:str(r.category), keywords:String(r.keywords??""), model:str(r.model), condition:str(r.condition),
    maxPrice:centsToDollars(r.max_price_cents), radiusMiles:Number(r.radius_miles??60),
    active:Boolean(r.active), notes:str(r.notes) };
}
export const searchToRow=(x:SavedSearch)=>({ name:x.name, platform:x.platform,
  category:x.category||null, keywords:x.keywords, model:x.model||null, condition:x.condition||null, max_price_cents:dollarsToCents(x.maxPrice),
  radius_miles:x.radiusMiles||60, active:x.active, notes:x.notes||null });
export const syncSearch=(x:SavedSearch)=>syncRow("saved_searches",x.id,searchToRow(x));
export function rowToDeal(r: Row): SourcingDeal {
  return { id:String(r.id), title:String(r.title), platform:String(r.platform),
    url:str(r.url), askingPrice:centsToDollars(r.asking_price_cents)??0,
    category:str(r.category), location:str(r.location),
    status:(String(r.status??"new") as SourcingDeal["status"]),
    expectedResale:centsToDollars(r.expected_resale_cents),
    targetProfit:centsToDollars(r.target_profit_cents)??100,
    expenses:centsToDollars(r.expenses_cents)??0,
    searchId:str(r.search_id), notes:str(r.notes), createdAt:str(r.created_at),
    seller:str(r.seller), condition:str(r.condition),
    priceHistory:Array.isArray(r.price_history)?r.price_history as {date:string;price:number}[]:undefined,
    sourceLabel:(r.source_label==="live"?"live":"manual") };
}
export const dealToRow=(x:SourcingDeal)=>({ title:x.title, platform:x.platform,
  url:x.url||null, asking_price_cents:dollarsToCents(x.askingPrice)??0,
  category:x.category||null, location:x.location||null, status:x.status,
  expected_resale_cents:dollarsToCents(x.expectedResale),
  target_profit_cents:dollarsToCents(x.targetProfit??100)??10000,
  expenses_cents:dollarsToCents(x.expenses??0)??0,
  search_id:isUuid(x.searchId)?x.searchId:null, notes:x.notes||null,
  seller:x.seller||null, condition:x.condition||null,
  price_history:x.priceHistory??[], source_label:x.sourceLabel??"manual" });
export const syncDeal=(x:SourcingDeal)=>syncRow("sourcing_deals",x.id,dealToRow(x));
export function rowToComp(r: Row): PriceComp {
  return { id:String(r.id), item:String(r.item), category:str(r.category),
    source:String(r.source), price:centsToDollars(r.price_cents)??0,
    compDate:dateOnly(r.comp_date)??"", url:str(r.url), notes:str(r.notes),
    kind:(r.kind==="asking"?"asking":"sold") };
}
export const compToRow=(x:PriceComp)=>({ item:x.item, category:x.category||null,
  source:x.source, price_cents:dollarsToCents(x.price)??0,
  comp_date:x.compDate||null, url:x.url||null, notes:x.notes||null, kind:x.kind??"sold" });
export const syncComp=(x:PriceComp)=>syncRow("price_comps",x.id,compToRow(x));

export function rowToPrefs(r: Row): NotificationPrefs {
  return { aging:Boolean(r.aging), followUp:Boolean(r.follow_up),
    missingCost:Boolean(r.missing_cost), dailySummary:Boolean(r.daily_summary),
    weeklyReport:Boolean(r.weekly_report), priceDrops:Boolean(r.price_drops),
    frequency:(["daily","weekly","off"].includes(String(r.frequency))
      ? r.frequency : "daily") as NotificationPrefs["frequency"] };
}
export const prefsToRow=(p:NotificationPrefs)=>({ aging:p.aging,
  follow_up:p.followUp, missing_cost:p.missingCost,
  daily_summary:p.dailySummary, weekly_report:p.weeklyReport,
  price_drops:p.priceDrops, frequency:p.frequency });
export const syncPrefs=(id:string,p:NotificationPrefs)=>
  syncRow("notification_prefs",id,prefsToRow(p));
export async function syncInquiryStatus(kind:"sell"|"pickup",id:string,status:string):Promise<SyncResult>{
  if(!supabaseConfigured())return ok();
  const db=createClient();
  if(!db||!isUuid(id))return {error:"Missing saved inquiry"};
  const {data,error}=await db.from(kind==="sell"?"sell_submissions":"pickup_requests")
    .update({status}).eq("id",id).select("id,status").single();
  return error||data?.status!==status?{error:"Update failed. Check the status migration and refresh."}:ok(id);
}

// The database replaces temporary IDs. Link the purchase to the saved row only.
export async function captureDraft(product:Product,purchase:Purchase) {
  const result=await syncProduct(product);
  if(result.error||(!result.id&&supabaseConfigured()))
    return {error:"Could not confirm the draft. Refresh inventory before retrying."} as const;
  const saved={...product,id:result.id??product.id};
  const linked={...purchase,productId:saved.id};
  const receipt=await syncPurchase(linked);
  if(receipt.error)return {error:"Inventory draft saved, but purchase not confirmed. Refresh and reconcile in Sales before retrying."} as const;
  return {product:saved,purchase:{...linked,id:receipt.id??linked.id}} as const;
}

// Status changes must never rewrite galleries or other editable fields.
export async function syncVisibility(before:Product,next:Product):Promise<SyncResult>{
  if(before.status==="sold" || next.status==="sold") return {error:"Use the sale workflow."};
  if(next.isPublished && publishBlockers(next).length) return {error:publishBlockers(next).join(", ")};
  if(!supabaseConfigured())return ok(before.id);
  const sb=createClient();
  if(!sb || !isUuid(before.id))return {error:"Refresh inventory before changing visibility."};
  const {error,data}=await sb.from("products").update({
    status:next.status,availability_verified:!!next.availabilityVerified,is_published:next.isPublished,
    ...(!next.isPublished?{published_at:null}:!before.isPublished?{published_at:new Date().toISOString()}:{})
  }).eq("id",before.id).eq("status",before.status).eq("is_published",before.isPublished).select("id").maybeSingle();
  if(error||!data)return {error:error?.message||"Item changed. Refresh inventory."};
  return ok(data.id);
}
