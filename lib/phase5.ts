
/* Phase 5 sourcing: manual, human-in-the-loop only.
   No scraping, no auto-messaging, no auto-purchase. Deals enter by
   owner paste/import; alerts are records the owner acts on personally. */

export const SOURCING_PLATFORMS = ["Facebook Marketplace","OfferUp","Craigslist","eBay","Swappa","Other"] as const;
export const WATCH_STATUSES = ["new","watching","contacted","inspecting","bought","passed","expired"] as const;
export type WatchStatus = typeof WATCH_STATUSES[number];

export interface SavedSearch { id:string; name:string; platform:string; category?:string;
  keywords:string; model?:string; condition?:string; maxPrice?:number|null; radiusMiles:number; active:boolean; notes?:string }
export interface SourcingDeal { id:string; title:string; platform:string; url?:string;
  askingPrice:number; category?:string; location?:string; status:WatchStatus;
  expectedResale?:number|null; targetProfit?:number; expenses?:number;
  searchId?:string; notes?:string; createdAt?:string; seller?:string; condition?:string;
  priceHistory?:{date:string;price:number}[]; sourceLabel?:"manual"|"live" }
export interface PriceComp { id:string; item:string; category?:string; source:string;
  price:number; compDate:string; url?:string; notes?:string; kind?:"sold"|"asking" }

/** Evaluate an imported deal. Resale must be owner/comp supplied —
    never invented: without it, verdict is "needs-resale". */
export function evaluateDeal(d:SourcingDeal){
  if(d.expectedResale==null||d.expectedResale<=0)
    return { verdict:"needs-resale" as const, maxBuyPrice:null, estimatedProfit:null,
      roiPercent:null, headroom:null,
      note:"Add expected resale (from price comps) to score this deal." };
  // Same formula as lib/calc dealAnalysis (inlined for node test imports)
  const target=d.targetProfit??100, expenses=d.expenses??0;
  const totalCost=d.askingPrice+expenses, profit=d.expectedResale-totalCost;
  const a={ maxBuyPrice:d.expectedResale-target-expenses, estimatedProfit:profit,
    roiPercent:totalCost>0?profit/totalCost*100:null,
    verdict:(profit>=150?"strong":profit>=target?"ok":profit>0?"thin":"pass") as "strong"|"ok"|"thin"|"pass" };
  return { verdict:a.verdict, maxBuyPrice:a.maxBuyPrice, estimatedProfit:a.estimatedProfit,
    roiPercent:a.roiPercent, headroom:a.maxBuyPrice-d.askingPrice,
    note: d.askingPrice<=a.maxBuyPrice
      ? "Asking price is at/under max buy — inspect/test in person before paying."
      : `Negotiate to ${Math.max(0,Math.floor(a.maxBuyPrice))} or pass.` };
}

/** Parse pasted alert text lines: "Title | $450 | https://..." (pipe or
    tab separated, price/url optional). Returns drafts, never fetches URLs. */
export function parseDealImport(text:string, platform:string): Omit<SourcingDeal,"id">[] {
  return text.split(/\n+/).map(l=>l.trim()).filter(Boolean).map(line=>{
    const url=line.match(/https?:\/\/\S+/)?.[0];
    const priceM=line.match(/\$\s?([\d,]+(?:\.\d{1,2})?)/);
    const title=line.replace(url??"","").replace(priceM?.[0]??"","")
      .split(/[|\t]/).map(s=>s.trim()).filter(Boolean)[0] ?? line;
    return { title, platform, url, askingPrice: priceM?Number(priceM[1].replace(/,/g,"")):0,
      status:"new" as WatchStatus };
  }).filter(d=>d.title.length>1);
}

export function compStats(comps:PriceComp[], item?:string){
  const rows=item?comps.filter(c=>c.item.toLowerCase().includes(item.toLowerCase())):comps;
  const prices=rows.map(c=>c.price).filter(p=>p>0).sort((a,b)=>a-b);
  if(!prices.length) return { count:0, median:null, min:null, max:null, mean:null };
  const mid=Math.floor(prices.length/2);
  const median=prices.length%2?prices[mid]:(prices[mid-1]+prices[mid])/2;
  return { count:prices.length, median, min:prices[0], max:prices[prices.length-1],
    mean:prices.reduce((a,b)=>a+b,0)/prices.length };
}

/** Suggested resale from comps: median, only with >=3 comps (else null). */
export function suggestedResale(comps:PriceComp[], item:string){
  const s=compStats(comps,item);
  return s.count>=3?s.median:null;
}

export function matchSearch(s:SavedSearch, d:SourcingDeal){
  if(!s.active) return false;
  if(s.platform && d.platform!==s.platform) return false;
  if(s.category && d.category && d.category!==s.category) return false;
  if(s.maxPrice!=null && d.askingPrice>s.maxPrice) return false;
  const terms=s.keywords.toLowerCase().split(/[\s,]+/).filter(t=>t.length>1);
  const hay=d.title.toLowerCase();
  return terms.length===0||terms.some(t=>hay.includes(t));
}

/* eBay Browse API readiness: env NAMES only. Disabled until owner
   supplies credentials via secure env config; no fake data ever. */
export const EBAY_ENV = ["EBAY_CLIENT_ID","EBAY_CLIENT_SECRET","EBAY_ENVIRONMENT"] as const;
export function ebayReadiness(env:Record<string,string|undefined>){
  const present=EBAY_ENV.filter(k=>!!env[k]);
  return { ready: present.length>=2, present,
    missing: EBAY_ENV.filter(k=>!env[k]),
    note:"Browse API (OAuth client-credentials) for price comps only. Owner creates eBay developer app and sets env vars server-side; never paste secrets in chat/admin." };
}

/* Vendor gates: connect only after official-API verification. */
export const VENDOR_GATES = [
  { vendor:"Marketplace Monitor", gates:["Official/authorized Facebook data access documented","Terms permit our use (no scraping/CAPTCHA bypass)","Export/API or webhook for alerts (no auto-messaging)","60-mile Austin radius filtering","Value audit: profitable deals/mo vs ~$50/mo cost","Owner approval to subscribe/renew/cancel"] },
  { vendor:"Flipify", gates:["Official API documentation verified (claim unverified 2026-12-17)","Data source authorization + ToS compliance","No auto-message/auto-buy features enabled","Pricing + cancellation terms reviewed","Owner approval before any subscription"] },
  { vendor:"eBay Browse API", gates:["Owner eBay developer account + app","Credentials in server env only (EBAY_CLIENT_ID/SECRET)","Rate limits + marketplace policy compliance","Comps labeled with source/date; no invented prices"] },
] as const;

/* ---- Deal intelligence expansion ---- */
/** Full economics: quick-sale (90% of normal) vs normal resale, fees,
    repair, transport. All inputs owner/comp supplied; nothing invented. */
export function dealEconomics(d:SourcingDeal & {fees?:number;repair?:number;transport?:number}){
  if(d.expectedResale==null||d.expectedResale<=0) return null;
  const normal=d.expectedResale, quickSale=Math.floor(normal*0.9/5)*5;
  const costs=(d.expenses??0)+(d.fees??0)+(d.repair??0)+(d.transport??0);
  const target=d.targetProfit??100;
  const net=(resale:number)=>resale-d.askingPrice-costs;
  return { normalResale:normal, quickSale, costs, targetProfit:target,
    maxBuy:quickSale-target-costs, maxBuyNormal:normal-target-costs,
    netQuick:net(quickSale), netNormal:net(normal),
    roiQuick:(d.askingPrice+costs)>0?net(quickSale)/(d.askingPrice+costs)*100:null };
}
/** 0-100 score + priority from headroom/profit/ROI/freshness. */
export function dealScore(d:SourcingDeal, now=new Date()){
  const e=evaluateDeal(d);
  if(e.verdict==="needs-resale") return { score:null, priority:"needs-data" as const };
  let score=50;
  if(e.headroom!=null) score+=Math.max(-30,Math.min(30,e.headroom/5));
  if(e.roiPercent!=null) score+=Math.max(-15,Math.min(20,(e.roiPercent-20)/2));
  const age=d.createdAt?(now.getTime()-new Date(d.createdAt).getTime())/864e5:0;
  if(age>7) score-=10; else if(age>3) score-=5;
  score=Math.round(Math.max(0,Math.min(100,score)));
  return { score, priority:(score>=75?"high":score>=55?"medium":"low") as "high"|"medium"|"low" };
}
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
export function findDuplicateDeals(deals:SourcingDeal[]){
  const seen=new Map<string,SourcingDeal[]>(); const dupes:{deal:SourcingDeal;matches:SourcingDeal[];reason:string}[]=[];
  for(const d of deals){
    const keys:[string,string][]=[];
    if(d.url) keys.push([`url:${d.url.split("?")[0].toLowerCase()}`,"same URL"]);
    keys.push([`tp:${norm(d.title)}|${d.askingPrice}`,"same title+price"]);
    if(d.seller) keys.push([`ts:${norm(d.title)}|${norm(d.seller)}`,"same title+seller"]);
    for(const [k,reason] of keys){
      const prev=seen.get(k)??[];
      if(prev.length&&!dupes.some(x=>x.deal.id===d.id)) dupes.push({deal:d,matches:prev,reason});
      seen.set(k,[...prev,d]);
    }
  }
  return dupes;
}
export function priceDrop(d:SourcingDeal){
  const h=d.priceHistory??[];
  if(h.length<2) return null;
  const first=h[0].price, last=h[h.length-1].price;
  return last<first?{from:first,to:last,drop:first-last,pct:(first-last)/first*100}:null;
}
export function recordPrice(d:SourcingDeal, price:number, date=new Date().toISOString().slice(0,10)):SourcingDeal{
  const h=d.priceHistory?.length?d.priceHistory:[{date:d.createdAt?.slice(0,10)??date,price:d.askingPrice}];
  return {...d,askingPrice:price,priceHistory:[...h,{date,price}]};
}
/** Sold vs asking comps kept distinct; suggested resale prefers sold. */
export function compStatsByKind(comps:PriceComp[], item?:string){
  return { sold:compStats(comps.filter(c=>(c.kind??"sold")==="sold"),item),
           asking:compStats(comps.filter(c=>c.kind==="asking"),item) };
}
export function suggestedResaleByKind(comps:PriceComp[], item:string){
  const sold=comps.filter(c=>(c.kind??"sold")==="sold");
  return suggestedResale(sold,item) ?? suggestedResale(comps,item);
}
export const FRAUD_INDICATORS=[
  "Price far below market with urgency/pressure to pay now",
  "Refuses in-person inspection/testing or public meetup",
  "Requests gift cards, wire, Zelle-to-stranger, or shipping payment",
  "Stock photos only / refuses exact-item photos or serial check",
  "Account brand-new, no history, copied listing text",
  "Device locked: iCloud/FRP/carrier finance — verify before paying",
  "Meetup location changes repeatedly or unsafe location",
] as const;
export const INSPECTION_CHECKLISTS:Record<string,string[]>={
  Phones:["IMEI clean + carrier unlock (No SIM Restrictions)","Battery health","Face/Touch ID, cameras, speakers, charging","iCloud/FRP signed out, factory reset"],
  Gaming:["Powers on, disc/digital test, controllers pair","HDMI/ports, fan noise, overheating","Account signed out, factory reset","Serial matches box/settings"],
  Laptops:["Battery cycles/health, charger included","Keyboard/trackpad/screen, ports","Activation/MDM lock off, reset","Storage/RAM matches listing"],
  Cameras:["Sensor/lens clean, shutter test","AF, stabilization, card slots","Battery + charger","Serial check"],
  Other:["Powers on, core function test","Cosmetic vs photos","Accessories as listed","Serial/model matches"],
};
export const checklistFor=(category?:string)=>INSPECTION_CHECKLISTS[category??"Other"]??INSPECTION_CHECKLISTS.Other;
/** One-click convert: sourced deal -> purchased inventory draft (no re-entry).
    Draft + unpublished + availability unverified until owner tests it. */
export function dealToInventoryDraft(d:SourcingDeal, id:string){
  const slug=norm(d.title).replace(/ /g,"-").slice(0,60)||"sourced-item";
  return { id, slug, title:d.title, shortTitle:d.title, category:d.category??"Other",
    brand:"", condition:d.condition??"Good", status:"draft" as const, isPublished:false,
    summary:"", highlights:[] as string[], included:[] as string[], notes:[] as string[],
    images:[] as string[], purchaseCost:d.askingPrice, purchaseSource:d.platform,
    supplier:d.seller, expectedPrice:d.expectedResale??null,
    price:d.expectedResale??null, externalListingUrl:d.url,
    source:"direct_purchase", costVerified:true, availabilityVerified:false,
    privateNotes:`Converted from sourcing deal (${d.platform})${d.url?` ${d.url}`:""}. Test before publishing.` };
}
export const dataLabel=(d:SourcingDeal)=>d.sourceLabel==="live"?"Live (official API)":"Manual import";
