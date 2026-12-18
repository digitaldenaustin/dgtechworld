import type { Product, Sale, Expense, AdSpend } from "./types";
import { socialCaption } from "./phase4";

/* Phase 7: content drafts/approval, reel templates, UTM, weekly report.
   Publishing is manual/approval-gated until official Meta permissions are
   granted; nothing here posts externally or spends money. */
export const REEL_TEMPLATES = [
  "New arrival","Featured product","Weekend deals","Price drop",
  "Available inventory showcase","Gaming bundle","Premium smartphone",
  "We Buy Electronics","Brand introduction",
  "Customer testimonial (genuine, authorized feedback only — template)",
] as const;
export const CONTENT_PLATFORMS = ["Facebook Page","Instagram","Facebook Marketplace","OfferUp","Craigslist","Website"] as const;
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
export function contentCalendar30(products:Product[], start=new Date()){
  const avail=products.filter(p=>p.isPublished&&p.status!=="sold"&&!p.isTestData);
  return Array.from({length:30},(_,i)=>{
    const date=new Date(start); date.setDate(date.getDate()+i);
    const theme=WEEK_THEMES[date.getDay()===0?6:date.getDay()-1];
    const product=avail.length?avail[i%avail.length]:undefined;
    return { day:i+1, date:date.toISOString().slice(0,10),
      weekday:date.toLocaleDateString("en-US",{weekday:"long"}), theme,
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
export function referralCode(name:string){
  return `DDA-${name.toUpperCase().replace(/[^A-Z0-9]+/g,"").slice(0,8)||"FRIEND"}`;
}
