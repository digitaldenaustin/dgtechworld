"use client";
import { useEffect, useState } from "react";
import type { Product, Sale, Expense, Customer, AdSpend, Purchase } from "./types";
import { seedProducts } from "./seed";
import { createClient, supabaseConfigured } from "./supabase/client";

export interface AdminData { products: Product[]; sales: Sale[]; expenses: Expense[];
  customers: Customer[]; ads: AdSpend[]; purchases: Purchase[] }
const KEY = "digital-den-os-v1";
export const emptyData = (): AdminData => ({ products: seedProducts, sales: [],
  expenses: [], customers: [], ads: [], purchases: [] });

export function loadLocal(): AdminData {
  try { const raw = localStorage.getItem(KEY);
    if (raw) return { ...emptyData(), ...JSON.parse(raw) }; } catch {}
  return emptyData();
}
export function saveLocal(d: AdminData) {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
}
export const uid = () => Math.random().toString(36).slice(2,10) + Date.now().toString(36);

/** Admin data hook. Supabase is source of truth when configured (products table,
 *  admin RLS); otherwise localStorage labeled dev-only in the UI. */
export function useAdminData() {
  const [data, setData] = useState<AdminData>(emptyData);
  const [ready, setReady] = useState(false);
  const [source, setSource] = useState<"supabase"|"local">("local");
  const [error, setError] = useState("");
  useEffect(() => { (async () => {
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        const { data: rows, error: err } = await sb.from("products").select("*")
          .order("created_at",{ascending:false});
        if (!err && rows) {
          setSource("supabase");
          setData(d => ({ ...d, products: rows.map(rowToProduct) }));
          setReady(true); return;
        }
        if (err) setError(`Supabase read failed (${err.message}); showing local dev data.`);
      }
    }
    setData(loadLocal()); setReady(true);
  })(); }, []);
  const update = (next: AdminData) => { setData(next); if (source==="local") saveLocal(next); };
  return { data, update, ready, source, error };
}
export function rowToProduct(r: Record<string, unknown>): Product {
  const n = (v:unknown) => v==null?null:Number(v);
  return { id:String(r.id), slug:String(r.slug), title:String(r.title),
    shortTitle:String(r.short_title??r.title), category:String(r.category), brand:String(r.brand),
    model:(r.model as string)??undefined, storage:(r.storage as string)??undefined,
    color:(r.color as string)??undefined, condition:String(r.condition),
    status:r.status as Product["status"], isPublished:Boolean(r.is_published),
    summary:String(r.summary??""), highlights:(r.highlights as string[])??[],
    included:(r.included as string[])??[], notes:(r.notes as string[])??[],
    defects:(r.defects as string)??undefined, testingNotes:(r.testing_notes as string)??undefined,
    batteryHealth:(r.battery_health as string)??undefined,
    carrierLock:(r.carrier_lock as string)??undefined,
    serialImeiPrivate:(r.serial_imei_private as string)??undefined,
    purchaseDate:(r.purchase_date as string)??undefined, purchaseCost:n(r.purchase_cost),
    purchaseSource:(r.purchase_source as string)??undefined,
    repairCost:Number(r.repair_cost??0), transportCost:Number(r.transport_cost??0),
    advertisingCost:Number(r.advertising_cost??0), expectedPrice:n(r.expected_price),
    minimumPrice:n(r.minimum_price), price:n(r.list_price),
    listingDate:(r.listing_date as string)??undefined,
    privateNotes:(r.private_notes as string)??undefined,
    images:[], createdAt:(r.created_at as string)??undefined };
}
export function productToRow(p: Product) {
  return { slug:p.slug, title:p.title, short_title:p.shortTitle, category:p.category,
    brand:p.brand, model:p.model||null, storage:p.storage||null, color:p.color||null,
    condition:p.condition, status:p.status, is_published:p.isPublished, summary:p.summary,
    highlights:p.highlights, included:p.included, notes:p.notes, defects:p.defects||null,
    testing_notes:p.testingNotes||null, battery_health:p.batteryHealth||null,
    carrier_lock:p.carrierLock||null, serial_imei_private:p.serialImeiPrivate||null,
    purchase_date:p.purchaseDate||null, purchase_cost:p.purchaseCost,
    purchase_source:p.purchaseSource||null, repair_cost:p.repairCost??0,
    transport_cost:p.transportCost??0, advertising_cost:p.advertisingCost??0,
    expected_price:p.expectedPrice, minimum_price:p.minimumPrice, list_price:p.price,
    listing_date:p.listingDate||null, private_notes:p.privateNotes||null };
}
/** Persist one product to Supabase when configured; returns error string or null. */
export async function syncProduct(p: Product): Promise<string|null> {
  if (!supabaseConfigured()) return null;
  const sb = createClient(); if (!sb) return null;
  const isUuid = /^[0-9a-f-]{36}$/.test(p.id);
  const { error } = isUuid
    ? await sb.from("products").update(productToRow(p)).eq("id", p.id)
    : await sb.from("products").insert(productToRow(p));
  return error ? error.message : null;
}
export async function syncSale(s: Sale, p?: Product): Promise<string|null> {
  if (!supabaseConfigured()) return null;
  const sb = createClient(); if (!sb) return null;
  const isUuid = (v?:string) => !!v && /^[0-9a-f-]{36}$/.test(v);
  const { error } = await sb.from("sales").insert({
    product_id: isUuid(s.productId) ? s.productId : null,
    sale_date: s.saleDate, platform: s.platform, sale_price: s.salePrice,
    fees: s.fees, shipping_cost: s.shippingCost, packaging_cost: s.packagingCost,
    other_expenses: s.otherExpenses, cost_basis: s.costBasis, notes: s.notes||null });
  if (error) return error.message;
  if (p && isUuid(p.id)) {
    const { error: e2 } = await sb.from("products")
      .update({ status:"sold", is_published:false, sold_date:s.saleDate }).eq("id", p.id);
    if (e2) return e2.message;
  }
  return null;
}
