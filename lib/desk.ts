"use client";
/* Records and actions behind the admin pages. Every write goes through the
   signed-in owner's account, so the database rules decide what is allowed.
   Amounts are integer cents here. */
import { db } from "./buyback";
import { CROSSPOST_CHANNELS, crosspostCaption, crosspostTaskId } from "./crosspost";
import { slugify } from "./format";
import { generateDescription } from "./listing";
import { austinDate } from "./operations";
import { productToRow, publishBlockers, rowToAdSpend, rowToExpense, rowToProduct, rowToSale, dollarsToCents } from "./store";
import { resolveImageUrls } from "./supabase/images";
import type { AdSpend, Expense, Product, Sale } from "./types";
import { parseSaid } from "./speech";

export type Task = { id: string; product_id: string; channel: string; action: string; status: string };
export type Message = {
  id: string; table: "sell_submissions" | "pickup_requests"; name: string; email: string; phone: string; consent: boolean;
  title: string; detail: string; photos: number; at: string; status: string; product?: string; quote?: string;
};
export type Desk = { products: Product[]; sales: Sale[]; expenses: Expense[]; ads: AdSpend[]; tasks: Task[]; messages: Message[]; waiting: number };
export const EMPTY: Desk = { products: [], sales: [], expenses: [], ads: [], tasks: [], messages: [], waiting: 0 };
type Row = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));
const OPEN = ["new", "reviewing", "offered", "accepted", "contacted", "pickup_scheduled", "confirmed"];

export async function loadDesk(): Promise<Desk> {
  const sb = db();
  if (!sb) throw Error("offline");
  const q = await Promise.all([
    sb.from("products").select("*, product_images(storage_path, alt_text, sort_order, is_primary)").order("created_at", { ascending: false }),
    sb.from("sales").select("*").order("sold_at", { ascending: false }),
    sb.from("expenses").select("*"),
    sb.from("ad_spend").select("*"),
    sb.from("distribution_tasks").select("id,product_id,channel,action,status"),
    sb.from("sell_submissions").select("*").in("status", OPEN).order("created_at", { ascending: false }),
    sb.from("pickup_requests").select("*").in("status", OPEN).order("created_at", { ascending: false }),
    sb.from("device_requests").select("id", { count: "exact", head: true }).eq("status", "open").eq("consent", true),
  ]);
  const bad = q.find((r) => r.error);
  if (bad) throw Error(bad.error!.message);
  const [p, sales, expenses, ads, tasks, sells, asks, waiting] = q as { data: Row[] | null; count?: number | null }[];
  const products = (p.data ?? []).map(rowToProduct).filter((x) => !x.isTestData && x.status !== "archived");
  const all = products.flatMap((x) => x.imagePaths ?? []);
  if (all.length) {
    // One signing request for every photo, then hand them back by position.
    await Promise.all(products.map(async (x) => { x.images = await resolveImageUrls(sb, x.imagePaths ?? []); }));
  }
  const person = (r: Row) => ({ id: s(r.id), name: s(r.customer_name) || "No name", email: s(r.customer_email), phone: s(r.customer_phone),
    consent: Boolean(r.contact_consent), at: s(r.created_at), status: s(r.status), photos: Array.isArray(r.photo_urls) ? r.photo_urls.length : 0 });
  return {
    products, sales: (sales.data ?? []).map(rowToSale), expenses: (expenses.data ?? []).map(rowToExpense), ads: (ads.data ?? []).map(rowToAdSpend),
    tasks: (tasks.data ?? []) as unknown as Task[], waiting: waiting.count ?? 0,
    messages: [
      ...(sells.data ?? []).map((r): Message => ({ ...person(r), table: "sell_submissions",
        title: [r.brand, r.model, r.storage].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(" ") || s(r.device_type) || "a device",
        detail: [r.condition, r.carrier, r.defects, r.included_accessories, r.details, r.asking_price_cents ? `Asking $${Number(r.asking_price_cents) / 100}` : ""].filter(Boolean).join(" · "),
        quote: r.estimate_low && r.estimate_high ? `$${Number(r.estimate_low) / 100}–$${Number(r.estimate_high) / 100}` : undefined })),
      ...(asks.data ?? []).map((r): Message => ({ ...person(r), table: "pickup_requests", product: s(r.product_id) || undefined,
        title: "", detail: [r.message, r.preferred_time].filter(Boolean).join(" · ") })),
    ].sort((a, b) => b.at.localeCompare(a.at)),
  };
}

/* ---- What needs the owner ---- */
export const isLive = (p: Product) => p.isPublished && p.status !== "sold";
export const isSold = (p: Product) => p.status === "sold";
export const saleOf = (d: Desk, p: Product) => d.sales.find((x) => x.productId === p.id);
export const isTestMessage = (m: Message) => /^\s*(?:test|qa)\b/i.test(m.name) || /\btest(?:er)?\b/i.test(m.name);
export const isNew = (m: Message) => ["new", "reviewing"].includes(m.status);
export const channelName = (id: string) => CROSSPOST_CHANNELS.find((c) => c.id === id)?.label ?? id;
/** Places the owner finishes by hand until each one is connected. */
export const PLACES = ["instagram_post", "facebook_page_post", "facebook_marketplace", "offerup"] as const;
export const isPosted = (d: Desk, p: Product, channel: string) =>
  d.tasks.some((t) => t.product_id === p.id && t.channel === channel && t.action === "publish" && t.status === "posted");
/** Only places where the item was really posted need a price or sold update. */
export const reminders = (d: Desk) =>
  d.tasks.filter((t) => ["update_price", "mark_sold", "remove"].includes(t.action) && ["pending_approval", "approved", "failed"].includes(t.status))
    .flatMap((t) => { const p = d.products.find((x) => x.id === t.product_id); return p && isPosted(d, p, t.channel) && (t.action === "update_price" ? isLive(p) : true) ? [{ t, p }] : []; });
export const needsSale = (d: Desk) => d.products.filter((p) => isSold(p) && !saleOf(d, p));
export const needsCost = (d: Desk) => d.products.filter((p) => (isSold(p) ? !!saleOf(d, p) : isLive(p)) && (p.purchaseCost == null || !p.costVerified));

/* ---- Actions. Each returns "" when it worked, or a plain message. ---- */
const LOST = "The connection dropped. Refresh to see if it was saved before trying again.";
const plain = (m?: string) =>
  !m ? LOST : /administrator|row-level|permission|jwt/i.test(m) ? "Your sign-in ended. Sign in again, then retry." : /fetch|network/i.test(m) ? LOST : "It wasn’t saved. Refresh and try again.";
async function run(f: () => Promise<string>) { try { return await f(); } catch (e) { return plain(e instanceof Error ? e.message : ""); } }

export type NewItem = { title: string; condition: string; price: number | null; cost: number | null; said: string; description?: string; photos: Blob[] };
const CATS: [RegExp, string][] = [
  [/watch|ray-?ban|smart ?glasses|fitbit|garmin|whoop|oura/i, "Wearables"], [/quest|vision pro|\bvr\b|psvr/i, "VR"], [/ipad|tablet|galaxy tab|kindle|surface go/i, "Tablets"],
  [/macbook|laptop|thinkpad|chromebook|notebook/i, "Laptops"], [/ps ?[345]|playstation|xbox|nintendo|switch|steam deck|rog ally/i, "Gaming"],
  [/airpods|headphone|earbuds|speaker|soundbar|bose|sonos|beats/i, "Audio"], [/drone|mavic|dji (?:mini|air|avata|neo|flip)/i, "Drones"],
  [/camera|gopro|osmo|canon|nikon|\blens\b|insta360/i, "Cameras"], [/iphone|galaxy|pixel|phone|motorola|oneplus/i, "Phones"], [/monitor|\bpc\b|imac|mac mini|gpu|rtx|desktop|ssd|screen/i, "Computers"]];
export const guessCategory = (t: string) => CATS.find(([r]) => r.test(t))?.[1] ?? "Other";
const BRANDS: [RegExp, string][] = [[/iphone|ipad|macbook|airpods|apple|imac/i, "Apple"], [/samsung|galaxy/i, "Samsung"], [/pixel|google/i, "Google"], [/ps ?[345]|playstation|sony/i, "Sony"], [/xbox|surface/i, "Microsoft"], [/nintendo|switch/i, "Nintendo"], [/quest|ray-?ban|meta/i, "Meta"], [/dji|mavic|osmo/i, "DJI"]];
export function draftProduct(n: Pick<NewItem, "title" | "condition" | "price" | "cost" | "said">): Product {
  const said = parseSaid(n.said), title = n.title.trim().replace(/\s+/g, " ");
  const p: Product = { id: "", slug: "", title, shortTitle: title, category: guessCategory(title), brand: BRANDS.find(([r]) => r.test(title))?.[1] ?? "",
    condition: n.condition, status: "draft", isPublished: false, summary: "", highlights: [], included: [], notes: ["Cash only", "Austin-area pickup — exact location shared once a pickup is arranged"], images: [],
    price: n.price == null ? null : n.price / 100, purchaseCost: n.cost == null ? null : n.cost / 100, costVerified: n.cost != null,
    storage: said.storage || undefined, batteryHealth: said.battery || undefined, carrierLock: said.unlocked ? "Factory unlocked — No SIM Restrictions" : undefined,
    testingNotes: undefined, listingDate: austinDate(), purchaseDate: n.cost == null ? undefined : austinDate() };
  p.description = [title + ". " + n.condition + " condition.", said.rest ? said.rest.charAt(0).toUpperCase() + said.rest.slice(1) + "." : "", "Inspect and test before paying. Cash only."].filter(Boolean).join(" ");
  if (!said.rest) p.description = generateDescription(p);
  p.summary = p.description;
  return p;
}
/** Saves as a private draft first, adds the photos, and only then goes live, so
 *  a dropped connection can never leave a half-finished item on the website.
 *  Pass the returned id back in to finish the same item after a failure. */
export async function addItem(n: NewItem, publish: boolean, resume?: string): Promise<{ id?: string; slug?: string; error: string }> {
  const sb = db();
  if (!sb) return { error: LOST };
  let id = resume, slug = "";
  const error = await run(async () => {
    const p = draftProduct(n);
    if (n.description?.trim()) p.description = p.summary = n.description.trim();
    if (id) {
      const { slug: _s, status: _t, is_published: _p, ...rest } = productToRow({ ...p, slug: "x" });
      void _s; void _t; void _p;
      const r = await sb.from("products").update(rest).eq("id", id).eq("is_published", false).select("slug").maybeSingle();
      if (r.error || !r.data) return plain(r.error?.message ?? "missing");
      slug = r.data.slug;
    } else {
      const base = slugify(p.title) || "item";
      for (let i = 0; !id && i < 4; i++) {
        slug = i ? `${base.slice(0, 70)}-${crypto.randomUUID().slice(0, 5)}` : base;
        const r = await sb.from("products").insert(productToRow({ ...p, slug })).select("id").single();
        if (r.data) id = r.data.id;
        else if (r.error?.code !== "23505") return plain(r.error?.message);
      }
      if (!id) return plain("name");
    }
    const old = await sb.from("product_images").select("storage_path").eq("product_id", id);
    if (old.error) return plain(old.error.message);
    if (!old.data.length && n.photos.length) {
      const paths = await Promise.all(n.photos.map(async (b, i) => {
        const path = `${slug}/${i + 1}-${crypto.randomUUID().slice(0, 8)}.jpg`;
        const up = await sb.storage.from("product-images").upload(path, b, { contentType: "image/jpeg" });
        if (up.error) throw Error("fetch photos");
        return path;
      }));
      const r = await sb.from("product_images").insert(paths.map((storage_path, i) => ({ product_id: id, storage_path, alt_text: p.title, sort_order: i, is_primary: i === 0 })));
      if (r.error) return plain(r.error.message);
    }
    if (n.cost != null) {
      const had = await sb.from("purchases").select("id").eq("product_id", id).limit(1);
      if (!had.error && !had.data.length)
        await sb.from("purchases").insert({ product_id: id, product_title: p.title, purchased_at: austinDate(), total_cost_cents: n.cost, source: "direct" });
    }
    return publish ? goLive(id!) : "";
  });
  return { id, slug, error };
}
async function goLive(id: string) {
  const r = await db()!.from("products").update({ is_published: true, status: "available", availability_verified: true, published_at: new Date().toISOString(), listing_date: austinDate() })
    .eq("id", id).gt("price_cents", 0).neq("status", "sold").select("id");
  return r.error ? plain(r.error.message) : r.data.length ? "" : "It’s saved, but it needs a price before it can go on the website.";
}
export const publishItem = (p: Product) => run(async () => {
  const blocked = publishBlockers({ ...p, availabilityVerified: true, status: "available" });
  if (blocked.length) return blocked.includes("no selling price") ? "Add a price first." : blocked.includes("no exact-item photo") ? "Add a photo first." : "This item can’t go on the website.";
  return goLive(p.id);
});
export const hideItem = (p: Product, archive = false) => run(async () => {
  const r = await db()!.from("products").update({ is_published: false, ...(archive ? { status: "archived" } : {}) }).eq("id", p.id).neq("status", "sold").select("id");
  return r.error ? plain(r.error.message) : r.data.length ? "" : "This item was already sold.";
});
export const editItem = (p: Product, v: { title: string; condition: string; description: string }) => run(async () => {
  const title = v.title.trim();
  if (title.length < 3) return "Type a name.";
  const r = await db()!.from("products").update({ title, short_title: title, condition: v.condition, description: v.description.trim() || null, summary: v.description.trim() }).eq("id", p.id).select("id");
  return r.error ? plain(r.error.message) : r.data.length ? "" : plain("missing");
});
const taskRow = (p: Product, channel: string, action: "publish" | "update_price" | "mark_sold", status: string) => ({
  id: crosspostTaskId(p.id, channel, action), product_id: p.id, channel, action, status, caption_en: crosspostCaption(p, "en", action), caption_es: crosspostCaption(p, "es", action),
  price_cents: dollarsToCents(p.price), photo_paths: p.imagePaths ?? [], last_error: null, updated_at: new Date().toISOString() });
/** Refuses when another person changed the price first. */
export const changePrice = (d: Desk, p: Product, cents: number) => run(async () => {
  const sb = db()!, was = dollarsToCents(p.price);
  const q = sb.from("products").update({ price_cents: cents, ...(p.compareAtPrice != null && dollarsToCents(p.compareAtPrice)! <= cents ? { compare_at_price_cents: null } : {}) }).eq("id", p.id).neq("status", "sold");
  const r = await (was == null ? q.or("price_cents.is.null,price_cents.eq.0") : q.eq("price_cents", was)).select("id");
  if (r.error) return plain(r.error.message);
  if (!r.data.length) return "Someone already changed or sold this item. Here is the latest.";
  const todo = PLACES.filter((c) => isPosted(d, p, c));
  if (todo.length) {
    const t = await sb.from("distribution_tasks").upsert(todo.map((c) => taskRow({ ...p, price: cents / 100 }, c, "update_price", "pending_approval")));
    if (t.error) return "The website price changed, but the reminders for other places weren’t saved.";
  }
  return "";
});
export const setPosted = (p: Product, channel: string) => run(async () => {
  const sb = db()!, r = await sb.from("distribution_tasks").upsert(taskRow(p, channel, "publish", "posted"));
  if (r.error) return plain(r.error.message);
  const t = await sb.from("distribution_tasks").delete().eq("id", crosspostTaskId(p.id, channel, "update_price"));
  return t.error ? plain(t.error.message) : "";
});
export const finishTask = (t: Task) => run(async () => {
  const r = await db()!.from("distribution_tasks").update({ status: "posted", updated_at: new Date().toISOString() }).eq("id", t.id).select("id");
  return r.error ? plain(r.error.message) : "";
});
const extras = (p: Product) => (dollarsToCents((p.repairCost ?? 0) + (p.accessoriesCost ?? 0) + (p.transportCost ?? 0) + (p.advertisingCost ?? 0)) ?? 0);
export const totalCost = (p: Product, cost: number) => cost + extras(p);
export const sellItem = (p: Product, price: number, channel = "local") => run(async () => {
  const cost = dollarsToCents(p.purchaseCost);
  const r = await db()!.rpc("record_inventory_sale", { purchase: cost, entry: { product_id: p.id, channel, sold_at: austinDate(), sale_price_cents: price, cost_cents: totalCost(p, cost ?? 0),
    fees_cents: 0, shipping_cents: 0, tax_cents: 0, packaging_cents: 0, other_expenses_cents: 0, notes: null, customer_name: null } });
  if (!r.error) return "";
  return /previous sales|status/i.test(r.error.message) ? "This item was already sold. Here is the latest." : /refresh/i.test(r.error.message) ? "This item changed a moment ago. Here is the latest, so try again." : plain(r.error.message);
});
/** Corrects the sale and, when a cost is given, what was paid for the item. */
export const saveNumbers = (p: Product, sale: Sale | undefined, price: number | null, cost: number | null) => run(async () => {
  const sb = db()!;
  if (cost != null) {
    const r = await sb.from("products").update({ cost_cents: cost, cost_verified: true }).eq("id", p.id).select("id");
    if (r.error || !r.data.length) return plain(r.error?.message ?? "missing");
  }
  if (sale) {
    const r = await sb.from("sales").update({ ...(price != null ? { sale_price_cents: price } : {}), ...(cost != null ? { cost_cents: totalCost(p, cost) } : {}) }).eq("id", sale.id).select("id");
    if (r.error) return plain(r.error.message);
    if (!r.data.length) return "This sale was undone by someone else. Here is the latest.";
  }
  return "";
});
/** For an item that was marked sold without a sale. */
export const addMissingSale = (p: Product, price: number, cost: number | null, day: string) => run(async () => {
  const sb = db()!, had = await sb.from("sales").select("id").eq("product_id", p.id).limit(1);
  if (had.error) return plain(had.error.message);
  if (had.data.length) return "This sale was already added. Here is the latest.";
  const paid = cost ?? dollarsToCents(p.purchaseCost);
  if (cost != null) {
    const c = await sb.from("products").update({ cost_cents: cost, cost_verified: true }).eq("id", p.id).select("id");
    if (c.error || !c.data.length) return plain(c.error?.message ?? "missing");
  }
  const r = await sb.from("sales").insert({ product_id: p.id, product_title: p.title, channel: "local", sold_at: day + "T18:00:00Z", sale_price_cents: price, cost_cents: totalCost(p, paid ?? 0) });
  return r.error ? plain(r.error.message) : "";
});
export const undoSale = (p: Product, sale: Sale, wasLive: boolean) => run(async () => {
  const sb = db()!, r = await sb.from("sales").delete().eq("id", sale.id).select("id");
  if (r.error) return plain(r.error.message);
  if (!r.data.length) return "This sale was already undone. Here is the latest.";
  const back = await sb.from("products").update({ status: "available", is_published: wasLive, sold_date: null }).eq("id", p.id).eq("status", "sold").select("id");
  if (back.error || !back.data.length) return "The sale was removed, but the item still says sold. Open Items and tap Put back on sale.";
  await sb.from("distribution_tasks").delete().eq("product_id", p.id).eq("action", "mark_sold");
  return "";
});
export const setMessage = (m: Message[], to: "contacted" | "done" | "ignore") => run(async () => {
  for (const table of ["sell_submissions", "pickup_requests"] as const) {
    const ids = m.filter((x) => x.table === table).map((x) => x.id);
    if (!ids.length) continue;
    const status = to === "contacted" ? "contacted" : table === "sell_submissions" ? (to === "done" ? "closed" : "declined") : to === "done" ? "completed" : "cancelled";
    const r = await db()!.from(table).update({ status }).in("id", ids).select("id");
    if (r.error || !r.data.length) return plain(r.error?.message ?? "missing");
  }
  return "";
});
/** Marked sold by mistake, with no sale to undo. Comes back hidden. */
export const restock = (p: Product) => run(async () => {
  const r = await db()!.from("products").update({ status: "available", is_published: false, sold_date: null }).eq("id", p.id).eq("status", "sold").select("id");
  return r.error ? plain(r.error.message) : "";
});
