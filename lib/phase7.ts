import type { Product, Sale, Expense, AdSpend } from "./types";
import { socialCaption } from "./phase4.ts";

/* Phase 7: content drafts/approval, reel templates, UTM, weekly report.
   Publishing is manual/approval-gated until official Meta permissions are
   granted; nothing here posts externally or spends money. */
export const REEL_TEMPLATES = [
  "New arrival","Featured product","Weekend deals","Price drop",
  "Available inventory showcase","Gaming bundle","Premium smartphone",
  "We Buy Electronics","Brand introduction",
  "Customer testimonial (genuine, authorized feedback only — template)",
] as const;
/* Instagram deferred by owner (2026-12-17): not offered for new drafts.
   Existing Instagram drafts/rows still load and display (data compat). */
export const CONTENT_PLATFORMS = ["Facebook Page","Facebook Marketplace","OfferUp","Craigslist","Website"] as const;
export const CONTENT_DRAFTS_STORAGE_KEY = "dda-content-drafts-v1";
export type DraftStatus = "draft"|"approved"|"scheduled"|"published"|"failed"|"cancelled";
export interface ContentDraft { id:string; productId?:string; platform:string;
  format:string; language:"en"|"es"; caption:string; assetName?:string;
  status:DraftStatus; scheduledFor?:string; externalUrl?:string;
  priceAtCreation?:number|null; createdAt:string }
export function utmLink(slug:string, source:string, medium="organic", campaign="phase7"){
  const s=source.toLowerCase().replace(/[^a-z0-9]+/g,"-");
  return `https://dgtechworld.com/products/${slug}?utm_source=${s}&utm_medium=${medium}&utm_campaign=${campaign}`;
}
export function draftFromProduct(p:Product, platform:string, format:string, lang:"en"|"es"):ContentDraft{
  return { id:`draft-${p.id}-${platform}-${format}-${lang}`.toLowerCase().replace(/[^a-z0-9-]+/g,"-"),
    productId:p.id, platform, format, language:lang,
    caption:`${socialCaption(p,lang,format==="story"?"story":"post")}\n${utmLink(p.slug,platform)}`,
    assetName:format==="reel"?`${p.slug}.mp4`:format==="story"?`${p.slug}-story.png`:`${p.slug}-post.png`,
    status:"draft", priceAtCreation:p.price, createdAt:new Date().toISOString() };
}
/** Stale = product sold/unpublished or price changed since draft creation. */
export function draftStale(d:ContentDraft, products:Product[]){
  if(!d.productId) return false;
  const p=products.find(x=>x.id===d.productId);
  if(!p||p.status==="sold"||!p.isPublished) return true;
  return d.priceAtCreation!=null && p.price!==d.priceAtCreation;
}
export const WEEK_THEMES = ["New arrivals","Featured product","Testing / demonstration",
  "We Buy Electronics","Weekend deals","Available inventory showcase","Weekly offers / approved price drops"] as const;
/** Calendar date (YYYY-MM-DD) in America/Chicago for an instant, so the
    date and weekday always agree regardless of viewer timezone. (Bug was:
    UTC ISO date paired with local weekday — e.g. 2026-12-18 shown Thursday.) */
export function chicagoDateString(d:Date):string{
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",
    year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
  const get=(t:string)=>parts.find(p=>p.type===t)?.value??"";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function contentCalendar30(products:Product[], start:Date|string=new Date()){
  const avail=products.filter(p=>p.isPublished&&p.status!=="sold"&&!p.isTestData);
  const startStr=typeof start==="string"?start.slice(0,10):chicagoDateString(start);
  const [y,m,dd]=startStr.split("-").map(Number);
  return Array.from({length:30},(_,i)=>{
    /* Noon UTC: date/weekday arithmetic immune to DST and viewer timezone. */
    const date=new Date(Date.UTC(y,(m||1)-1,(dd||1)+i,12));
    const dow=date.getUTCDay();
    const theme=WEEK_THEMES[dow===0?6:dow-1];
    const product=avail.length?avail[i%avail.length]:undefined;
    return { day:i+1, date:date.toISOString().slice(0,10),
      weekday:date.toLocaleDateString("en-US",{weekday:"long",timeZone:"UTC"}), theme,
      product:product?.title??"—", slug:product?.slug??"",
      format:i%3===0?"Reel":i%3===1?"Post":"Story",
      language:i%2?"ES":"EN", time:"6:30 PM CT (starting assumption — adjust from insights)",
      status:"draft — approval required" };
  });
}
export function weeklyReport(sales:Sale[], expenses:Expense[], ads:AdSpend[],
  products:Product[], inquiries:number, since=new Date(Date.now()-7*864e5)){
  const inWeek=(d?:string)=>!!d&&new Date(d)>=since;
  const ws=sales.filter(s=>inWeek(s.saleDate)&&!s.isTestData);
  const revenue=ws.reduce((a,s)=>a+s.salePrice,0);
  const confirmedProfit=ws.filter(s=>s.costBasis>0)
    .reduce((a,s)=>a+s.salePrice-s.costBasis-s.fees-s.shippingCost-s.packagingCost-s.otherExpenses,0);
  const unknownCostSales=ws.filter(s=>!(s.costBasis>0)).length;
  const opex=expenses.filter(e=>inWeek(e.date)).reduce((a,e)=>a+e.amount,0);
  const marketing=ads.filter(a=>inWeek(a.date)).reduce((a,x)=>a+x.amount,0);
  const unknownCostInventory=products.filter(p=>p.status!=="sold"&&!p.isTestData&&p.purchaseCost==null).length;
  return { sales:ws.length, revenue, confirmedProfit, unknownCostSales, opex,
    marketing, netConfirmed:confirmedProfit-opex-marketing, inquiries,
    unknownCostInventory,
    note:"Confirmed profit excludes unknown-cost sales/inventory; never treat missing cost as $0." };
}
/* ---- Draft persistence mapping (Supabase content_drafts, migration 013) ---- */
const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function draftToRow(d:ContentDraft){
  return { id:d.id,
    product_id:d.productId&&UUID_RE.test(d.productId)?d.productId:null,
    platform:d.platform, format:d.format, language:d.language,
    caption:d.caption, asset_name:d.assetName??null, status:d.status,
    scheduled_for:d.scheduledFor?new Date(d.scheduledFor).toISOString():null,
    external_url:d.externalUrl??null,
    price_at_creation_cents:d.priceAtCreation!=null?Math.round(d.priceAtCreation*100):null,
    created_at:d.createdAt, updated_at:new Date().toISOString() };
}
export function rowToDraft(r:Record<string,unknown>):ContentDraft{
  return { id:String(r.id), productId:r.product_id?String(r.product_id):undefined,
    platform:String(r.platform??""), format:String(r.format??"post"),
    language:r.language==="es"?"es":"en", caption:String(r.caption??""),
    assetName:r.asset_name?String(r.asset_name):undefined,
    status:(["draft","approved","scheduled","published","failed","cancelled"]
      .includes(String(r.status))?r.status:"draft") as DraftStatus,
    scheduledFor:r.scheduled_for?String(r.scheduled_for):undefined,
    externalUrl:r.external_url?String(r.external_url):undefined,
    priceAtCreation:r.price_at_creation_cents!=null?Number(r.price_at_creation_cents)/100:null,
    createdAt:String(r.created_at??new Date().toISOString()) };
}
/** Parse localStorage fallback payload; corrupt data yields no drafts. */
export function parseStoredDrafts(raw:string|null):ContentDraft[]{
  if(!raw) return [];
  try{ const v=JSON.parse(raw); if(!Array.isArray(v)) return [];
    return v.filter(x=>x&&typeof x.id==="string"&&typeof x.caption==="string")
      .map(x=>({ ...x, language:x.language==="es"?"es":"en",
        status:["draft","approved","scheduled","published","failed","cancelled"]
          .includes(x.status)?x.status:"draft" })) as ContentDraft[];
  }catch{ return []; }
}
/** Merge DB + local drafts by id; local copy wins (it holds the latest
    edits made while Supabase was unavailable), newest first. */
export function mergeDrafts(db:ContentDraft[], local:ContentDraft[]):ContentDraft[]{
  const byId=new Map<string,ContentDraft>();
  for(const d of db) byId.set(d.id,d);
  for(const d of local) byId.set(d.id,d);
  return [...byId.values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
export function referralCode(name:string){
  return `DDA-${name.toUpperCase().replace(/[^A-Z0-9]+/g,"").slice(0,8)||"FRIEND"}`;
}
