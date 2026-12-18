import type { Product, Sale, AdSpend, Customer } from "./types";
import { formatPrice } from "./format";
import { dealAnalysis, ebayProfit, productAging, saleNetProfit } from "./calc";
import { PICKUP_NOTE, SERVICE_PHRASE_WITH_RADIUS } from "./brand";

/** Category testing checklists (P1). Owner ticks in admin; results go in
 *  testingNotes/defects. Never auto-marked. */
export const TESTING_CHECKLISTS: Record<string,string[]> = {
  Phones:["IMEI clean / not blacklisted","Factory unlocked verified (No SIM Restrictions)","Activation lock off, signed out","Battery health recorded","Screen/touch/True Tone","Cameras, Face/Touch ID","Speakers, mic, charging port","Wi-Fi, Bluetooth, cellular signal","Buttons, haptics, water indicators"],
  Gaming:["Powers on, no error codes","Disc drive reads (if applicable)","Controller pairing, sticks/buttons","HDMI output, fan noise, thermals","Storage health / factory reset","Account signed out, not banned","Cables and accessories counted"],
  Computers:["Battery cycle count/health","SSD health, RAM verified","Screen, keyboard, trackpad","Ports, Wi-Fi, camera, speakers","Activation/MDM lock off","Factory reset completed"],
  Cameras:["Sensor clean, shutter count","Lens glass, AF, stabilization","IBIS, EVF/LCD, dials","Video record test","Battery, charger, card slots"],
  Drones:["Motors/props, gimbal calibration","GPS lock, compass, IMU","Camera/record test","Battery cycles, swelling check","Controller link, account unbound"],
  Tablets:["Activation lock off","Battery health, charging","Screen/touch, Pencil pairing","Cameras, speakers, Wi-Fi/cellular"],
  Wearables:["Activation lock off, unpaired","Battery health","Sensors (HR/SpO2/ECG)","Crown/buttons, band condition"],
  VR:["Lenses/scratches, tracking cameras","Controllers drift test","Account signed out","Battery, charging, audio","Factory reset completed"],
  Audio:["Both sides play, ANC/transparency","Battery/case charging","Bluetooth pairing, firmware","Ear tips/cushions condition"],
  Other:["Powers on","Core function tested","Accessories counted","Defects photographed"],
};
export const checklistFor = (cat:string) => TESTING_CHECKLISTS[cat] ?? TESTING_CHECKLISTS.Other;

export type ListingPlatform = "Facebook Marketplace"|"OfferUp"|"eBay"|"Swappa"|"Digital Den Austin";
/** Per-platform listing copy EN/ES from verified product facts only.
 *  Price: owner's asking price; eBay suggestion grosses up est. fees so
 *  net ≈ local price (labeled estimate, owner confirms). */
export function platformListing(p:Product, platform:ListingPlatform, lang:"en"|"es"="en") {
  const price = p.price ?? 0;
  const ebayGross = price ? Math.ceil((price+25+0.4)/(1-0.136*1.0825)) : 0;
  const suggestedPrice = platform==="eBay" ? ebayGross : price;
  const unlocked = /no sim restrictions/i.test(p.carrierLock ?? "");
  const title = `${p.title}${p.storage?` ${p.storage}`:""}${unlocked?" Unlocked":""} - ${p.condition}`.slice(0, platform==="eBay"?140:100);
  const facts = [p.summary, p.testingNotes?`Tested: ${p.testingNotes}`:"",
    p.batteryHealth?`Battery: ${p.batteryHealth}`:"",
    p.included.length?`Includes: ${p.included.join(", ")}`:"",
    p.defects?`Please note: ${p.defects}`:"No known defects."].filter(Boolean);
  const en = [...facts, unlocked?"Factory unlocked for all carriers — No SIM Restrictions.":"",
    platform==="eBay"||platform==="Swappa" ? "Ships insured, signature on delivery. Exact-item photos."
      : `Cash only. Firm. No trades/holds. ${PICKUP_NOTE} ${SERVICE_PHRASE_WITH_RADIUS} Inspect and test before paying.`];
  const es = [...facts, unlocked?"Desbloqueado para todas las compañías — Sin restricciones de SIM.":"",
    platform==="eBay"||platform==="Swappa" ? "Envío asegurado con firma. Fotos del artículo exacto."
      : "Solo efectivo. Precio firme. Sin cambios ni apartados. Recogida local en el área de Austin. Inspecciona y prueba antes de pagar."];
  return { title, description:(lang==="es"?es:en).filter(Boolean).join("\n"),
    suggestedPrice, priceNote: platform==="eBay"&&price
      ? `Estimate: grossed up from ${formatPrice(price)} local for ~13.6% fees + shipping; verify current fees.` : "Owner asking price." };
}

/** Local cash vs online (eBay est.) deal comparison. Advisory only. */
export function dealCompare(input:{purchasePrice:number;localResale:number;onlineResale:number;
  repairs?:number;accessories?:number;transport?:number;shipping?:number;targetProfit?:number}) {
  const local = dealAnalysis({purchasePrice:input.purchasePrice,expectedResalePrice:input.localResale,
    repairs:input.repairs,accessories:input.accessories,transport:input.transport,targetProfit:input.targetProfit});
  const ebay = ebayProfit(input.onlineResale,input.purchasePrice,input.shipping??25,0.136,0.4,0.0825,
    (input.repairs??0)+(input.accessories??0)+(input.transport??0));
  return { local, ebay, better: local.estimatedProfit>=ebay.profit?"local":"online" as const };
}

/** P5 analytics from real admin data only; unverified excluded from capital. */
export function analytics(products:Product[], sales:Sale[], ads:AdSpend[], customers:Customer[], now=new Date()) {
  const verified = products.filter(p=>p.costVerified&&p.availabilityVerified&&p.status!=="sold"&&!p.isTestData);
  const capitalTied = verified.reduce((a,p)=>a+(p.purchaseCost??0)+(p.repairCost??0)+(p.accessoriesCost??0),0);
  const sold = sales.filter(s=>!s.isTestData);
  const by = (key:(s:Sale)=>string) => { const m=new Map<string,{count:number;revenue:number;net:number}>();
    for(const s of sold){const k=key(s)||"Unknown";const v=m.get(k)??{count:0,revenue:0,net:0};
      v.count++;v.revenue+=s.salePrice;v.net+=saleNetProfit(s);m.set(k,v);} return [...m.entries()]; };
  const catOf = (s:Sale)=>products.find(p=>p.id===s.productId)?.category ?? "Unknown";
  const adTotal = ads.filter(a=>!a.isTestData).reduce((a,x)=>a+x.amount,0);
  const adInquiries = ads.reduce((a,x)=>a+(x.qualifiedInquiries??0),0);
  const adSales = ads.reduce((a,x)=>a+(x.salesAttributed??0),0);
  const slow = verified.map(p=>({p,age:productAging(p,now)}))
    .filter(x=>(x.age.days??0)>=14).sort((a,b)=>(b.age.days??0)-(a.age.days??0));
  const daysToSell = sold.filter(s=>s.productId).map(s=>{
    const p=products.find(x=>x.id===s.productId); const start=p?.originalListingDate||p?.listingDate||p?.purchaseDate;
    return start?Math.max(0,Math.round((Date.parse(s.saleDate)-Date.parse(start))/86400000)):null;
  }).filter((d):d is number=>d!=null);
  return { capitalTied, verifiedCount:verified.length,
    unverifiedCount:products.filter(p=>p.status==="pending_verification").length,
    byCategory:by(catOf), byPlatform:by(s=>s.platform),
    adTotal, costPerInquiry:adInquiries?adTotal/adInquiries:null,
    costPerSale:adSales?adTotal/adSales:null,
    avgDaysToSell:daysToSell.length?daysToSell.reduce((a,b)=>a+b,0)/daysToSell.length:null,
    turnover:verified.length?sold.length/verified.length:null,
    slow:slow.map(x=>({title:x.p.title,days:x.age.days,action:x.age.action})),
    referrals:[...customers.reduce((m,c)=>m.set(c.referralSource||"Unknown",(m.get(c.referralSource||"Unknown")??0)+1),new Map<string,number>())],
    followUps:customers.filter(c=>c.consent&&c.status!=="sold"&&c.status!=="closed"),
  };
}
