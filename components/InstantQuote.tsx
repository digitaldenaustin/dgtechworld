"use client";
import { useEffect, useMemo, useState } from "react";
import { Banknote, ClipboardCheck, Copy, Check, MessageSquareText, Phone, Mail, ShieldCheck } from "lucide-react";
import { FacebookIcon, InstagramIcon } from "./ContactIcons";
import { useLang } from "./Language";
import { categories, spanish, mayQuote, empty, type Answers, type Option, type Range } from "@/lib/trade";
import { db, dollars } from "@/lib/buyback";
/* Single authoritative pricing source: admin-controlled Supabase trade-in
   system (trade_options/trade_estimate, same as TradeWizard). No hard-coded
   prices. Damaged/broken-back/locked/unsure/other/unpriced/no-range =>
   manual review, NO monetary estimate. Storage = admin catalog sizes only
   (officially supported configurations per model). */
const GRADES=[
 {key:"Premium",en:"Like New",es:"Como nuevo",enDef:"No scratches or dents, battery 90%+, everything works, original parts.",esDef:"Sin rayones ni golpes, batería 90%+, todo funciona, piezas originales."},
 {key:"Excellent",en:"Excellent",es:"Excelente",enDef:"Near-perfect, battery 90%+, everything works, no cracks.",esDef:"Casi perfecto, batería 90%+, todo funciona, sin grietas."},
 {key:"Good",en:"Good",es:"Bueno",enDef:"Light scratches, battery 85%+, everything works, no cracks.",esDef:"Rayones leves, batería 85%+, todo funciona, sin grietas."},
 {key:"Fair",en:"Fair",es:"Regular",enDef:"Visible wear, dents or scratches, battery below 85%, still fully working.",esDef:"Desgaste visible, golpes o rayones, batería menor a 85%, aún funciona."},
 {key:"Damaged",en:"Damaged",es:"Dañado",enDef:"Cracked screen/back, faulty parts, liquid damage or missing parts. Manual review — no instant estimate.",esDef:"Pantalla/tapa rota, fallas, daño por líquido o piezas faltantes. Revisión manual — sin estimación instantánea."},
] as const;
export function InstantQuote(){
 const es=useLang().lang==="es",t=(en:string,sp:string)=>es?sp:en;
 const [list,setList]=useState<Option[]>([]),[status,setStatus]=useState("loading");
 const [cat,setCat]=useState(""),[modelId,setModelId]=useState(""),[other,setOther]=useState("");
 const [a,setAnswers]=useState<Answers>(empty()),[busy,setBusy]=useState(false);
 const [result,setResult]=useState<{quote:Range|null;reason?:"condition"|"unpriced"}|null>(null),[copied,setCopied]=useState(false);
 useEffect(()=>{let live=true;(async()=>{try{const r=await db()?.rpc("trade_options");if(!live)return;if(!r?.data?.length)throw Error();setList(r.data as Option[]);setStatus("ready");}catch{if(live)setStatus("offline");}})();return()=>{live=false;};},[]);
 const cats=useMemo(()=>categories.filter(c=>list.some(x=>x.category===c)),[list]);
 const models=useMemo(()=>list.filter(x=>!cat||x.category===cat),[list,cat]);
 const choice=list.find(x=>x.id===modelId),isOther=modelId==="__other";
 const modelName=isOther?other.trim():choice?.model??"",isPhone=choice?.kind==="Phone",sizes=choice?.sizes??[];
 const set=(p:Partial<Answers>)=>{setAnswers(prev=>({...prev,...p}));setResult(null);};
 const complete=!!modelName&&a.owned!==""&&a.grade!==""&&a.working!==""&&a.damage!==""&&(!sizes.length||a.size!=="")&&(!isPhone||(a.back!==""&&a.unlocked!==""));
 async function check(){if(busy||!complete)return;setBusy(true);let quote:Range|null=null;let reason:"condition"|"unpriced"="condition";
  /* Quotable answers but no range = model unpriced/inactive in admin pricing
     (preview dev DB may lack pricing rows) — say so clearly, never invent. */
  try{if(!isOther&&choice&&mayQuote(choice,a)){reason="unpriced";const r=await db()?.rpc("trade_estimate",{device:choice.id,answers:a});
   const row=(Array.isArray(r?.data)?r.data[0]:r?.data) as {low:number|string;high:number|string}|undefined;
   const low=Number(row?.low),high=Number(row?.high);
   if(Number.isFinite(low)&&Number.isFinite(high)&&low>0&&high>=low)quote={low,high};}}catch{quote=null;}
  setResult({quote,reason});setBusy(false);}
 const grade=GRADES.find(g=>g.key===a.grade),quote=result?.quote??null;
 const summary=[modelName,a.size&&a.size!=="unsure"?a.size:"",grade?(es?grade.es:grade.en):""].filter(Boolean).join(" · ");
 const quoteText=quote?(es?`¡Hola DigitalDen! Mi estimación instantánea: ${summary} — ${dollars(quote.low)}–${dollars(quote.high)} en efectivo estimado. Entiendo que el precio final se confirma tras la inspección en persona. Quiero acordar un encuentro en Austin.`:`Hi DigitalDen! My instant estimate: ${summary} — ${dollars(quote.low)}–${dollars(quote.high)} estimated cash. I understand the final price is confirmed after in-person inspection. I'd like to arrange a meetup in Austin.`):(es?`¡Hola DigitalDen! Quiero una revisión manual de mi ${summary||"dispositivo"}. Puedo enviar fotos.`:`Hi DigitalDen! I'd like a manual review for my ${summary||"device"}. I can send photos.`);
 const copyQuote=async()=>{try{await navigator.clipboard.writeText(quoteText);setCopied(true);setTimeout(()=>setCopied(false),2500);}catch{setCopied(false);}};
 const btn="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition",label="grid gap-1.5 text-sm font-semibold";
 const yn=(key:keyof Answers,title:string)=>(<label className={label}>{title}<select className="input" value={a[key]} onChange={e=>set({[key]:e.target.value} as Partial<Answers>)}><option value="">{t("Select…","Selecciona…")}</option><option value="yes">{t("Yes","Sí")}</option><option value="no">No</option><option value="unsure">{t("Not sure","No sé")}</option></select></label>);
 return(<section aria-labelledby="instant-quote" className="card mt-7 p-4 sm:p-7">
  <p className="eyebrow">{t("Instant estimate · No obligation","Estimación instantánea · Sin compromiso")}</p>
  <h2 id="instant-quote" className="mt-2 text-2xl font-bold tracking-tight">{t("What's your device worth?","¿Cuánto vale tu dispositivo?")}</h2>
  <p className="muted mt-1 text-sm leading-6">{t("Pick your device to see an estimated cash range in seconds. This is an estimate only — your final offer is confirmed after in-person inspection.","Elige tu dispositivo y ve un rango estimado en efectivo en segundos. Es solo una estimación — la oferta final se confirma tras la inspección en persona.")}</p>
  {status!=="ready"&&<p role="status" className="muted mt-3 text-sm">{status==="loading"?t("Loading models…","Cargando modelos…"):t("Model catalog unavailable right now — choose “Other / not listed” below for a manual review.","Catálogo no disponible — elige «Otro / no listado» para revisión manual.")}</p>}
  <div className="mt-5 grid gap-4 sm:grid-cols-2">
   <label className={label}>{t("1. Device type","1. Tipo de dispositivo")}<select className="input" value={cat} onChange={e=>{setCat(e.target.value);setModelId("");set({size:""});}}><option value="">{t("All types","Todos")}</option>{cats.map(c=><option key={c} value={c}>{es?spanish[categories.indexOf(c)]:c}</option>)}</select></label>
   <label className={label}>{t("2. Model","2. Modelo")}<select className="input" value={modelId} onChange={e=>{setModelId(e.target.value);const m=list.find(x=>x.id===e.target.value);if(m)setCat(m.category);set({size:""});}}><option value="">{t("Select model…","Selecciona modelo…")}</option>{models.map(m=><option key={m.id} value={m.id}>{m.model}</option>)}<option value="__other">{t("Other / not listed (manual review)","Otro / no listado (revisión manual)")}</option></select></label>
   {isOther&&<label className={label}>{t("Your model","Tu modelo")}<input className="input" value={other} maxLength={95} placeholder={t("Brand & model","Marca y modelo")} onChange={e=>{setOther(e.target.value);setResult(null);}}/></label>}
   {sizes.length>0&&<label className={label}>{t("3. Storage / size","3. Almacenamiento / tamaño")}<select className="input" value={a.size} onChange={e=>set({size:e.target.value})}><option value="">{t("Select…","Selecciona…")}</option>{sizes.map(s=><option key={s} value={s}>{s}</option>)}<option value="unsure">{t("Not sure (manual review)","No sé (revisión manual)")}</option></select></label>}
   {isPhone&&yn("unlocked",t("4. Unlocked for all carriers?","4. ¿Liberado para todas las compañías?"))}
   {yn("working",t("Does everything work?","¿Funciona todo?"))}
   {isPhone&&yn("back",t("Is the back glass cracked or broken?","¿Está roto el cristal trasero?"))}
   {yn("damage",t("Any other damage, liquid exposure or missing parts?","¿Otros daños, líquido o piezas faltantes?"))}
   {yn("owned",t("Is it yours, fully paid off, no account/company locks?","¿Es tuyo, pagado y sin bloqueos de cuenta o empresa?"))}
  </div>
  <fieldset className="mt-5"><legend className="text-sm font-semibold">{t("Condition (best to worst)","Estado (de mejor a peor)")}</legend>
   <div className="mt-2 grid gap-2 sm:grid-cols-2">{GRADES.map(g=>(<label key={g.key} className="cursor-pointer"><input type="radio" name="quote-condition" value={g.key} className="sr-only peer" checked={a.grade===g.key} onChange={()=>set({grade:g.key})}/><span className="block h-full rounded-xl border border-slate-200 px-3.5 py-3 peer-checked:bg-blue-50 peer-checked:border-blue-600 peer-focus-visible:ring-2"><strong className="block text-sm">{es?g.es:g.en}</strong><span className="muted mt-0.5 block text-[13px] leading-5">{es?g.esDef:g.enDef}</span></span></label>))}</div>
  </fieldset>
  <button type="button" className="btn mt-5 w-full sm:w-auto" disabled={!complete||busy} onClick={check}><Banknote size={18}/>{busy?"…":t("See my estimate","Ver mi estimación")}</button>
  {!complete&&<p className="muted mt-2 text-[13px]">{t("Answer every question above to see the estimate or manual-review options.","Responde todas las preguntas para ver la estimación o la revisión manual.")}</p>}
  {result&&(<div role="status" className="mt-5 overflow-hidden rounded-3xl bg-slate-950 p-5 text-white shadow-xl sm:p-7">
   <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{quote?t("Your instant estimate","Tu estimación instantánea"):t("Manual review needed","Revisión manual necesaria")}</p>
   {quote?(<><p className="mt-3 text-sm text-slate-300">{summary}</p><p className="mt-1 text-5xl font-black tracking-tight sm:text-6xl">{dollars(quote.low)}–{dollars(quote.high)}</p><p className="mt-1 text-sm font-semibold text-slate-300">{t("Estimated cash — final price confirmed after in-person inspection.","Efectivo estimado — precio final confirmado tras inspección en persona.")}</p></>)
   :<p className="mt-3 font-semibold leading-6">{result.reason==="unpriced"?t("We don't have instant pricing for this model right now, so no automatic estimate is shown. Send photos and details below and we'll review it personally before discussing a price.","Ahora no tenemos precio instantáneo para este modelo, por eso no se muestra estimación automática. Envía fotos y detalles abajo y lo revisaremos personalmente antes de hablar del precio."):t("No automatic estimate for this device or condition. Send photos and details below and we'll review it personally before discussing a price.","Sin estimación automática para este dispositivo o estado. Envía fotos y detalles abajo y lo revisaremos personalmente antes de hablar del precio.")}</p>}
   <p className="mt-4 text-sm text-slate-300">{t("One tap to send us this and arrange your Austin meetup:","Un toque para enviarnos esto y acordar tu encuentro en Austin:")}</p>
   <div className="mt-3 grid gap-2.5">
    <button type="button" onClick={copyQuote} className={`${btn} bg-white hover:bg-slate-200`} style={{color:"#020617"}}>{copied?<Check size={18}/>:<Copy size={18}/>}{copied?t("Quote copied!","¡Cotización copiada!"):t("Copy my quote","Copiar mi cotización")}</button>
    <a href={`sms:+15125937387?&body=${encodeURIComponent(quoteText)}`} className={`${btn} bg-blue-600 text-white hover:bg-blue-500`}><MessageSquareText size={20}/><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{t("Text message","Mensaje de texto")}</span><span className="block">(512) 593-7387</span></span></a>
    <a href="tel:+15125937387" className={`${btn} bg-slate-800 text-white hover:bg-slate-700`}><Phone size={20}/><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{t("Call us","Llámanos")}</span><span className="block">(512) 593-7387</span></span></a>
    <div className="grid gap-2.5 sm:grid-cols-2">
     <a aria-label={es?"Escribir a DigitalDen en Instagram @shopdigitaldenatx":"Message DigitalDen on Instagram @shopdigitaldenatx"} href="https://instagram.com/shopdigitaldenatx" target="_blank" rel="noreferrer" className={`${btn} bg-gradient-to-r from-fuchsia-700 via-pink-700 to-orange-700 text-white hover:opacity-90`}><InstagramIcon size={20}/><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">Instagram</span><span className="block">@shopdigitaldenatx</span></span></a>
     <a aria-label={es?"Escribir a DigitalDen en Facebook ShopDigitalDen":"Message DigitalDen on Facebook ShopDigitalDen"} href="https://facebook.com/ShopDigitalDen" target="_blank" rel="noreferrer" className={`${btn} bg-[#1464cc] text-white hover:opacity-90`}><FacebookIcon size={20}/><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">Facebook</span><span className="block">ShopDigitalDen</span></span></a>
    </div>
    <a href={`mailto:digitaldenaustin@gmail.com?subject=${encodeURIComponent(es?"Cotización instantánea DigitalDen":"DigitalDen instant quote")}&body=${encodeURIComponent(quoteText)}`} className={`${btn} border border-slate-600 text-white hover:bg-slate-800`}><Mail size={20}/><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{t("Email","Correo")}</span><span className="block break-all">digitaldenaustin@gmail.com</span></span></a>
   </div>
   <p className="mt-3 text-center text-[13px] text-slate-400">{t("Copy the quote, then paste it into Instagram or Facebook.","Copia la cotización y pégala en Instagram o Facebook.")}</p>
  </div>)}
  <div className="mt-6 border-t border-slate-200 pt-5">
   <h3 className="flex items-center gap-2 font-bold"><ClipboardCheck size={18} className="text-blue-700"/>{t("Quote terms — please read","Términos de la cotización — por favor lee")}</h3>
   <ul className="muted mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6">{(es?["Esto es solo una estimación, no una oferta garantizada ni un compromiso de compra.","El precio final puede cambiar tras la inspección en persona según el estado real, batería, funcionamiento, reparaciones, piezas originales y elegibilidad.","Pagamos en efectivo solo después de inspeccionar y probar el dispositivo contigo en el área de Austin. Sin envío por correo. Sin compromiso: puedes rechazar y quedarte con tu equipo."]:["This is an estimate only — not a guaranteed offer and not a promise to buy.","The final price may change after in-person inspection, depending on actual condition, battery health, functionality, repair history, original parts, and eligibility.","Cash is paid only after we inspect and test the device with you at an Austin-area meetup. No mail-in shipping. No obligation: you may decline and keep your device."]).map(l=><li key={l}>{l}</li>)}</ul>
   <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-blue-700">{t("Full quote terms","Términos completos")}</summary>
    <ul className="muted mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6">{(es?["Si el estado real es mejor o peor que el seleccionado (Como nuevo → Excelente → Bueno → Regular), la oferta final sube o baja según corresponda.","Solo compramos dispositivos tuyos, pagados por completo y sin bloqueos de cuenta (iCloud/Google), compañía o empresa. Trae identificación y prueba de propiedad si la tienes; respalda y borra tus datos antes del encuentro.","Los dispositivos dañados, con cristal trasero roto, con fallas, bloqueados o no listados no reciben estimación automática: requieren revisión manual con fotos.","Las estimaciones pueden cambiar en cualquier momento según la demanda y el inventario."]:["If the real condition is better or worse than selected (Like New → Excellent → Good → Fair), the final offer moves up or down accordingly.","We only buy devices you own, fully paid off, with no account (iCloud/Google), carrier, or company locks. Bring ID and proof of ownership if available; back up and erase your data before the meetup.","Damaged devices, broken back glass, faulty, locked, or unlisted models get no automatic estimate: they need manual review with photos.","Estimates can change at any time based on demand and current inventory."]).map(l=><li key={l}>{l}</li>)}</ul>
   </details>
   <p className="muted mt-3 flex items-center gap-2 text-[13px]"><ShieldCheck size={16} className="shrink-0 text-emerald-700"/>{t("Meet at a staffed public place. Exact location is shared once arranged.","Encuentro en un lugar público con personal. La ubicación exacta se comparte al acordarlo.")}</p>
  </div>
 </section>);
}
