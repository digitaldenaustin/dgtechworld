import type { AdSpend, Customer, PlatformListing, Product, Sale } from "./types";

/* Instagram deferred by owner: not selectable for new campaigns/spend.
   metricsByPlatform still reports historical Instagram rows (data compat). */
export const MARKETING_PLATFORMS = ["Facebook","OfferUp","Google","Organic"] as const;

/* ---- Campaign metrics (from ad_spend rows; no invented data) ---- */
export interface CampaignMetrics { spend:number; impressions:number; clicks:number;
  inquiries:number; conversions:number; revenue:number; ctr:number|null;
  cpc:number|null; costPerInquiry:number|null; cpa:number|null;
  conversionRate:number|null; roi:number|null }
export function campaignMetrics(rows: AdSpend[]): CampaignMetrics {
  const s = rows.reduce((a,r)=>({ spend:a.spend+(r.amount||0),
    impressions:a.impressions+(r.impressions||0), clicks:a.clicks+(r.clicks||0),
    inquiries:a.inquiries+(r.qualifiedInquiries??r.messages??0),
    conversions:a.conversions+(r.salesAttributed||0),
    revenue:a.revenue+(r.revenueAttributed||0) }),
    {spend:0,impressions:0,clicks:0,inquiries:0,conversions:0,revenue:0});
  const div=(a:number,b:number)=>b>0?a/b:null;
  return { ...s, ctr:div(s.clicks,s.impressions), cpc:div(s.spend,s.clicks),
    costPerInquiry:div(s.spend,s.inquiries), cpa:div(s.spend,s.conversions),
    conversionRate:div(s.conversions,s.inquiries),
    roi:s.spend>0?(s.revenue-s.spend)/s.spend:null };
}
export function metricsByPlatform(rows: AdSpend[]) {
  /* Historical platforms no longer selectable (e.g. Instagram) still report. */
  const historical=[...new Set(rows.map(r=>r.platform).filter(Boolean))]
    .filter(p=>!MARKETING_PLATFORMS.some(m=>p.toLowerCase().includes(m.toLowerCase())));
  return [...MARKETING_PLATFORMS,...historical].map(platform=>({ platform,
    metrics:campaignMetrics(rows.filter(r=>
      r.platform.toLowerCase().includes(platform.toLowerCase()) ||
      (platform==="Facebook"&&/meta/i.test(r.platform)))) }))
    .filter(x=>x.metrics.spend>0||x.metrics.impressions>0||x.platform==="Organic");
}

/* ---- Budget simulator: editable assumptions, never a guarantee ---- */
export interface SimAssumptions { avgProfitPerSale:number; inquiryToSaleRate:number;
  clickToInquiryRate:number; costPerClick:number }
export function budgetSimulation(budget:number, a:SimAssumptions) {
  const clicks = a.costPerClick>0 ? budget/a.costPerClick : 0;
  const inquiries = clicks*a.clickToInquiryRate;
  const sales = inquiries*a.inquiryToSaleRate;
  const grossProfit = sales*a.avgProfitPerSale;
  return { budget, clicks, inquiries, sales, grossProfit,
    netProfit: grossProfit-budget,
    breakEvenSales: a.avgProfitPerSale>0 ? budget/a.avgProfitPerSale : null,
    requiredInquiries: a.inquiryToSaleRate>0 && a.avgProfitPerSale>0
      ? (budget/a.avgProfitPerSale)/a.inquiryToSaleRate : null,
    roi: budget>0 ? (grossProfit-budget)/budget : null };
}

/* ---- Marketplace performance diagnostics ---- */
export interface ListingDiagnosis { listing:PlatformListing; product?:Product;
  issue:string; recommendation:string; ageDays:number|null }
export function diagnoseListings(listings:PlatformListing[], products:Product[],
  sales:Sale[], now=new Date()): ListingDiagnosis[] {
  const soldIds=new Set(sales.map(s=>s.productId));
  return listings.filter(l=>l.status!=="sold").map(l=>{
    const product=products.find(p=>p.id===l.productId);
    const ageDays=l.listedDate?Math.floor((now.getTime()-new Date(l.listedDate).getTime())/864e5):null;
    const views=l.views??0, inq=l.inquiries??0;
    let issue="Healthy / insufficient data", recommendation="Keep monitoring; refresh photos weekly.";
    if (views<25 && (ageDays??0)>=3){ issue="Low views";
      recommendation="Improve first photo + title keywords, renew/relist, try another platform, consider promotion."; }
    else if (views>=100 && inq===0){ issue="High views, no inquiries";
      recommendation="Price likely high vs market or details unclear: add condition/battery/accessories, test a small price adjustment (owner approval)."; }
    else if (inq>=3 && !soldIds.has(l.productId)){ issue="Inquiries without sale";
      recommendation="Review replies/price flexibility, add pickup/testing reassurance, follow up consented leads, consider alternative platform."; }
    else if ((ageDays??0)>=21){ issue="Aging 21d+";
      recommendation="Alternative channel, bundle accessories, wholesale exit review (owner approval for price changes)."; }
    return { listing:l, product, issue, recommendation, ageDays };
  }).sort((a,b)=>(b.ageDays??0)-(a.ageDays??0));
}
export function promoComparison(ads:AdSpend[]){
  return metricsByPlatform(ads).map(x=>({platform:x.platform,...x.metrics}))
    .sort((a,b)=>(a.costPerInquiry??Infinity)-(b.costPerInquiry??Infinity));
}

/* ---- Wanted-device matching + consent workflows (prepare only, never send) ---- */
export interface DeviceRequest { id:string; customerName:string; contact?:string;
  wanted:string; category?:string; maxPrice?:number|null; consent:boolean;
  notifyRestock:boolean; notifyPriceDrop:boolean; status:string; notes?:string;
  createdAt?:string }
export function matchRequests(requests:DeviceRequest[], products:Product[]){
  const avail=products.filter(p=>p.isPublished&&p.status==="available"&&(p.stock??1)>0&&!p.isTestData);
  return requests.filter(r=>r.status!=="closed").map(r=>{
    const tokens=(s:string)=>s.toLowerCase().replace(/(\d)\s*(gb|tb)\b/g,"$1$2").split(/[^a-z0-9]+/).filter(Boolean);
    const terms=tokens(r.wanted);
    const matches=avail.filter(p=>{
      const hay=`${p.title} ${p.brand} ${p.model??""} ${p.category} ${p.storage??""}`.toLowerCase();
      const words=new Set(tokens(hay));
      const termHit=terms.length>0 && terms.every(t=>words.has(t));
      const catHit=!r.category||p.category===r.category;
      const priceHit=r.maxPrice==null||(p.price!=null&&p.price>0&&p.price<=r.maxPrice);
      return termHit&&catHit&&priceHit;
    });
    return { request:r, matches,
      notifyReady: Boolean(r.contact?.trim()) && r.consent && (r.notifyRestock||r.notifyPriceDrop) && matches.length>0 };
  });
}
export function referralSummary(customers:Customer[], sales:Sale[]){
  const bySource=new Map<string,number>();
  customers.forEach(c=>{const k=c.referralSource||"unknown";bySource.set(k,(bySource.get(k)??0)+1);});
  const repeat=new Map<string,number>();
  sales.forEach(s=>{if(s.customerName)repeat.set(s.customerName,(repeat.get(s.customerName)??0)+1);});
  return { sources:[...bySource].map(([source,count])=>({source,count})).sort((a,b)=>b.count-a.count),
    repeatCustomers:[...repeat].filter(([,n])=>n>1).map(([name,sales])=>({name,sales})),
    consented:customers.filter(c=>c.consent).length };
}

/* ---- Social content: captions + weekly calendar from real inventory ---- */
export function socialCaption(p:Product, lang:"en"|"es", format:"post"|"story"|"promo"){
  const price=p.price!=null?`$${p.price}`:(lang==="es"?"Precio por mensaje":"Message for price");
  const unlock=/no sim restrictions/i.test(p.carrierLock??"");
  if(lang==="es") return `${format==="story"?"¡Disponible ahora! ":""}${p.title} — ${price}\nCondición: ${p.condition}${p.batteryHealth?` · Batería ${p.batteryHealth}`:""}${unlock?"\nDesbloqueado para todas las compañías — Sin restricciones de SIM.":""}\nProbado, fotos del artículo exacto. Recogida en el área de Austin (60 millas); inspecciona y prueba antes de pagar. Efectivo, precio firme.\n#AustinTX #ElectrónicaUsada #DigitalDen`;
  return `${format==="story"?"Available now! ":""}${p.title} — ${price}\nCondition: ${p.condition}${p.batteryHealth?` · Battery ${p.batteryHealth}`:""}${unlock?"\nFactory unlocked for all carriers — No SIM Restrictions.":""}\nTested, exact-item photos. Austin-area pickup within 60 miles; inspect and test before paying. Cash, firm price.\n#AustinTX #UsedElectronics #DigitalDen`;
}
export function weeklyCalendar(products:Product[]){
  const avail=products.filter(p=>p.isPublished&&p.status==="available"&&!p.isTestData);
  const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const kinds=["Product post (FB+IG)","Story: available now","Sell-your-tech post","Product post ES","Story: testing/inspection","Weekend pickup post","Weekly recap / wanted devices"];
  return days.map((day,i)=>({ day, kind:kinds[i],
    product: avail.length?avail[i%avail.length]:undefined,
    note: avail.length?"Use exact-item photo; caption generator below.":"No verified published inventory — post Sell/educational content only, never fake stock." }));
}

/* ---- SEO landing pages: curated, real content (no city-spam duplicates) ---- */
export interface LandingPage { slug:string; title:string; heading:string;
  description:string; category?:string; intro:string; faqs:{q:string;a:string}[] }
const faq=(item:string)=>[
 {q:`Can I inspect the ${item} before paying?`,a:"Yes. Every device can be inspected and tested at pickup before you pay. Exact pickup location is shared once a pickup is arranged."},
 {q:"Where do you serve?",a:"Austin and surrounding communities within 60 miles, including Round Rock, Pflugerville, Cedar Park, Georgetown, Kyle, San Marcos, Killeen and Temple. Local pickup only — no storefront, no delivery promise."},
 {q:"What payment do you accept?",a:"Cash at pickup, firm prices unless a listing says otherwise. First come, first served; no holds or trades on sale listings."}];
export const LANDING_PAGES: LandingPage[] = [
 {slug:"used-iphones-austin",category:"Phones",title:"Used iPhones in Austin, TX — Tested & Unlocked",
  heading:"Used iPhones in Austin",description:"Buy tested used iPhones in Austin and surrounding communities within 60 miles. Exact-item photos, battery health disclosed, inspect before paying.",
  intro:"Every iPhone is tested (Face ID, cameras, speakers, charging, battery health) and photographed as the exact unit you will receive. Verified unlocked phones state No SIM Restrictions in English and Spanish.",faqs:faq("iPhone")},
 {slug:"ps5-austin",category:"Gaming",title:"Used PS5 & Gaming Consoles in Austin, TX",
  heading:"PS5 and gaming consoles in Austin",description:"Tested PlayStation 5, Xbox and Nintendo consoles for Austin-area pickup within 60 miles. Inspect and test before paying.",
  intro:"Consoles are tested for disc/digital function, controllers, HDMI, Wi-Fi and overheating, with included accessories listed exactly. PS5 Pro units are identified by their three-slit side plates.",faqs:faq("console")},
 {slug:"macbooks-austin",category:"Laptops",title:"Used MacBooks & Laptops in Austin, TX",
  heading:"Used MacBooks and laptops in Austin",description:"Tested MacBook Pro/Air and Windows laptops in Austin within 60 miles. Battery, storage and condition disclosed; local pickup.",
  intro:"Laptops are checked for battery cycle/health where available, keyboard, trackpad, ports, Wi-Fi and activation/iCloud lock status before listing.",faqs:faq("laptop")},
 {slug:"cameras-drones-austin",category:"Cameras",title:"Used Cameras & Drones in Austin, TX",
  heading:"Cameras and drones in Austin",description:"Tested Sony/Canon mirrorless cameras and DJI drones for Austin-area pickup within 60 miles.",
  intro:"Cameras are tested for sensor, shutter, autofocus and lens condition; drones for motors, gimbal, GPS and battery health. Included lenses/batteries are listed exactly.",faqs:faq("camera or drone")},
 {slug:"sell-electronics-austin",title:"Sell Your Electronics in Austin, TX — Cash Offer",
  heading:"Sell your electronics in Austin",description:"Sell phones, consoles, MacBooks, cameras and electronics locally in Austin within 60 miles. Send details for a straightforward cash offer after inspection.",
  intro:"Send the model, storage, condition, photos and asking price through the Sell form. Offers are confirmed after in-person inspection and testing; payment is cash at pickup.",faqs:[
   {q:"How fast do I get an offer?",a:"After you submit complete details and photos, you receive a straightforward local offer; final price is confirmed after inspection."},
   {q:"What do you buy?",a:"Phones, tablets, gaming consoles, MacBooks/laptops, cameras, drones, VR, smartwatches, audio and other consumer electronics."},
   {q:"Where do we meet?",a:"Austin-area pickup within our 60-mile service area; exact location is arranged privately once an offer is accepted."}]},
 {slug:"round-rock-electronics",title:"Used Electronics in Round Rock, TX — DigitalDen",
  heading:"Used electronics near Round Rock",description:"Tested phones, PS5 consoles, MacBooks and cameras serving Round Rock and surrounding communities within 60 miles of Austin.",
  intro:"DigitalDen serves Round Rock, Pflugerville, Cedar Park, Georgetown, Leander and Hutto with tested electronics, exact-item photos and local pickup arranged privately.",faqs:faq("device")},
];
export const landingBySlug=(slug:string)=>LANDING_PAGES.find(p=>p.slug===slug);
