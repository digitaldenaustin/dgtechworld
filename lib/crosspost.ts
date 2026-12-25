import type { Product } from "./types";
/* Cross-posting distribution queue (preview).
   Website is source of truth. Publishing a product creates one task per
   channel; a human/agent posts each approved task on that platform (no
   official posting APIs exist for Marketplace/OfferUp/Nextdoor/groups),
   then records the external URL here. Price/sold changes create sync
   tasks. Nothing here posts externally or spends money. Craigslist is
   intentionally excluded for now (owner direction 2026-12-25). */
export const CROSSPOST_CHANNELS = [
  { id:"facebook_marketplace", label:"Facebook Marketplace", format:"listing" },
  { id:"offerup", label:"OfferUp", format:"listing" },
  { id:"nextdoor", label:"Nextdoor", format:"post" },
  { id:"facebook_groups", label:"Facebook local groups", format:"post" },
  { id:"facebook_page_post", label:"Facebook Page post", format:"post" },
  { id:"instagram_post", label:"Instagram post", format:"post" },
  { id:"facebook_reel", label:"Facebook Reel", format:"reel" },
  { id:"instagram_reel", label:"Instagram Reel", format:"reel" },
  { id:"tiktok", label:"TikTok", format:"reel" },
] as const;
export type CrosspostChannel = typeof CROSSPOST_CHANNELS[number]["id"];
export type CrosspostAction = "publish"|"update_price"|"mark_sold"|"remove";
export type CrosspostStatus = "pending_approval"|"approved"|"posted"|"failed"|"skipped"|"cancelled";
export interface CrosspostTask {
  id:string; productId:string; channel:CrosspostChannel|string;
  action:CrosspostAction; status:CrosspostStatus;
  captionEn:string; captionEs:string; price:number|null;
  photoPaths:string[]; externalUrl?:string; attempts:number;
  lastError?:string; createdAt:string; updatedAt?:string;
}
const money=(n:number|null)=>n==null?"Message for price":`$${n.toLocaleString("en-US")}`;
export function crosspostCaption(p:Product, lang:"en"|"es", action:CrosspostAction="publish"){
  const specs=Object.entries(p.specs??{}).filter(([,v])=>v).map(([k,v])=>`${k}: ${v}`);
  const detail=[p.storage,p.color,p.batteryHealth?`Battery ${p.batteryHealth}`:"",...specs].filter(Boolean).join(" · ");
  const unlock=/no sim restrictions|factory unlocked/i.test(p.carrierLock??"");
  const url=`https://dgtechworld.com/products/${p.slug}`;
  if(action==="mark_sold"||action==="remove")
    return lang==="es"?`VENDIDO: ${p.title}. Ya no está disponible. Más electrónicos probados: dgtechworld.com`
      :`SOLD: ${p.title}. No longer available. More tested electronics: dgtechworld.com`;
  if(lang==="es") return [
    `${p.title} — ${money(p.price)}`,
    `Condición: ${p.condition}${detail?` · ${detail}`:""}`,
    unlock?"Desbloqueado para todas las compañías — Sin restricciones de SIM.":"",
    p.defects?`Defectos: ${p.defects}`:"",
    p.included?.length?`Incluye: ${p.included.join(", ")}`:"",
    "Fotos del artículo exacto. Recogida en el área de Austin; inspecciona y prueba antes de pagar.",
    "Efectivo, precio firme, sin cambios ni apartados. Primero en llegar, primero en comprar.",
    "Llama/texto 512-593-7387", url, "#AustinTX #ElectrónicaUsada #DigitalDen",
  ].filter(Boolean).join("\n");
  return [
    `${p.title} — ${money(p.price)}`,
    `Condition: ${p.condition}${detail?` · ${detail}`:""}`,
    unlock?"Factory unlocked for all carriers — No SIM Restrictions.":"",
    p.defects?`Defects: ${p.defects}`:"",
    p.included?.length?`Included: ${p.included.join(", ")}`:"",
    "Exact-item photos. Austin-area pickup; inspect and test before paying.",
    "Cash only, firm price, no trades, no holds. First come, first served.",
    "Call/text 512-593-7387", url, "#AustinTX #UsedElectronics #DigitalDen",
  ].filter(Boolean).join("\n");
}
export const crosspostTaskId=(productId:string,channel:string,action:string)=>
  `xp-${productId}-${channel}-${action}`.toLowerCase().replace(/[^a-z0-9-]+/g,"-");
export function queueForProduct(p:Product, action:CrosspostAction="publish", now=new Date()):CrosspostTask[]{
  if(p.isTestData) return [];
  if(action==="publish"&&(!p.isPublished||p.status==="sold"||!p.price||!p.images?.length)) return [];
  return CROSSPOST_CHANNELS.map(c=>({
    id:crosspostTaskId(p.id,c.id,action), productId:p.id, channel:c.id, action,
    status:"pending_approval" as const,
    captionEn:crosspostCaption(p,"en",action), captionEs:crosspostCaption(p,"es",action),
    price:p.price, photoPaths:p.imagePaths??p.images??[],
    attempts:0, createdAt:now.toISOString(),
  }));
}
/** Merge freshly generated tasks into existing queue without duplicates:
    an active (pending/approved/failed) task for same product+channel+action
    is refreshed with latest caption/price; posted history is preserved. */
export function mergeQueue(existing:CrosspostTask[], incoming:CrosspostTask[]):CrosspostTask[]{
  const byId=new Map(existing.map(t=>[t.id,t]));
  for(const t of incoming){
    const old=byId.get(t.id);
    if(!old){ byId.set(t.id,t); continue; }
    if(["pending_approval","approved","failed"].includes(old.status))
      byId.set(t.id,{...old,captionEn:t.captionEn,captionEs:t.captionEs,price:t.price,photoPaths:t.photoPaths});
  }
  return [...byId.values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
export const approveAll=(tasks:CrosspostTask[],productId:string)=>
  tasks.map(t=>t.productId===productId&&t.status==="pending_approval"?{...t,status:"approved" as const}:t);
export const retryTask=(tasks:CrosspostTask[],id:string)=>
  tasks.map(t=>t.id===id&&t.status==="failed"?{...t,status:"approved" as const,attempts:t.attempts+1,lastError:undefined}:t);
/** Sync tasks needed when a product changes after distribution. */
export function syncActionFor(before:Product,next:Product):CrosspostAction|null{
  if(next.status==="sold"&&before.status!=="sold") return "mark_sold";
  if(before.isPublished&&!next.isPublished) return "remove";
  if(!before.isPublished&&next.isPublished) return "publish";
  if(next.isPublished&&before.price!==next.price) return "update_price";
  return null;
}
export function taskToRow(t:CrosspostTask){
  return { id:t.id, product_id:/^[0-9a-f-]{36}$/i.test(t.productId)?t.productId:null,
    channel:t.channel, action:t.action, status:t.status,
    caption_en:t.captionEn, caption_es:t.captionEs,
    price_cents:t.price==null?null:Math.round(t.price*100),
    photo_paths:t.photoPaths, external_url:t.externalUrl??null,
    attempts:t.attempts, last_error:t.lastError??null,
    created_at:t.createdAt, updated_at:new Date().toISOString() };
}
export function rowToTask(r:Record<string,unknown>):CrosspostTask{
  return { id:String(r.id), productId:String(r.product_id??""), channel:String(r.channel),
    action:(r.action as CrosspostAction)??"publish",
    status:(r.status as CrosspostStatus)??"pending_approval",
    captionEn:String(r.caption_en??""), captionEs:String(r.caption_es??""),
    price:r.price_cents==null?null:Number(r.price_cents)/100,
    photoPaths:Array.isArray(r.photo_paths)?r.photo_paths.map(String):[],
    externalUrl:r.external_url?String(r.external_url):undefined,
    attempts:Number(r.attempts??0), lastError:r.last_error?String(r.last_error):undefined,
    createdAt:String(r.created_at??new Date().toISOString()),
    updatedAt:r.updated_at?String(r.updated_at):undefined };
}
