"use client";
import {Exchange} from "./Exchange";
import {sourceLabel} from "@/lib/acquisition";
import { useEffect, useState } from "react";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { ContactConsent, saveContactIfRemembered } from "./ContactConsent";
import {validContact} from "@/lib/contactValidation";
import {RequestReceipt} from "./RequestReceipt";
import { trackConversion } from "@/lib/analytics";
import { useLang } from "@/components/Language";import { CONTACT, productSms, smsLink } from "@/lib/brand";import { MessageSquareText, Phone } from "lucide-react";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Customer inquiry / pickup request -> pickup_requests (anon INSERT-only
 *  RLS, status forced 'new', message length-capped). Mailto fallback when
 *  the database is not configured or the insert fails. No exact pickup
 *  location is ever shown or promised here. */
export function ProductActions({price,title,slug}:{price:string;title?:string;slug?:string}) {
  const { t } = useLang();
  const go=(kind:string)=>{ window.dispatchEvent(new CustomEvent("dda-inquiry-kind",{detail:kind}));
    document.getElementById("inquire")?.scrollIntoView({behavior:"smooth",block:"start"}); };const {lang}=useLang();
  return (<>
    <div className="mt-5 grid gap-2.5"><a className="font-bold text-xs underline" href="/safety">{lang==="es"?"Venta final · Tal cual · Ver reglas":"Final sale · As is · Read exchange rules"}</a>
      <button type="button" onClick={()=>go("pickup")} className="btn w-full" style={{minHeight:56,fontSize:17}}>{t("sendPickup")}</button>
      <button type="button" onClick={()=>go("inquiry")} className="btn-ghost w-full" style={{minHeight:52,fontSize:16}}>{t("inquiryTab")}</button><div className="grid grid-cols-2 gap-2.5"><a href={title?productSms(title,slug,lang):smsLink(lang==="es"?"Hola, tengo una pregunta.":"Hi, I have a question.")} className="btn-ghost w-full flex items-center justify-center gap-2" style={{minHeight:52,fontSize:16}}><MessageSquareText size={18} aria-hidden />{lang==="es"?"Escríbenos":"Text Us"}</a><a href={CONTACT.tel} className="btn-ghost w-full flex items-center justify-center gap-2" style={{minHeight:52,fontSize:16}}><Phone size={18} aria-hidden />{lang==="es"?"Llamar":"Call Us"}</a></div>
    </div>
    <div className="fixed inset-x-0 z-40 grid grid-cols-[auto_1fr_1fr] [&_button]:!px-1 [&_button]:!text-sm [&_button]:!whitespace-normal items-center gap-2 border-t border-[var(--line)] bg-[var(--surface)]/95 px-3 py-2 backdrop-blur min-[600px]:hidden"
      style={{bottom:"calc(62px + env(safe-area-inset-bottom))"}}>
      <span className="text-lg font-bold">{price}</span>
      <button type="button" onClick={()=>go("pickup")} className="btn" style={{minHeight:48}}>{t("sendPickup")}</button>
      <button type="button" onClick={()=>go("inquiry")} className="btn-ghost" style={{minHeight:48}}>{t("inquiryTab")}</button>
    </div></>);
}
export function InquiryForm({ productId, slug, title, price }:
  {productId:string; slug:string; title:string; price?:string}) {
  const { t,lang } = useLang();
  const [kind,setKind] = useState<"inquiry"|"pickup">("inquiry");
  const [state,setState] = useState<"idle"|"sending"|"done"|"error">("idle");
  const [msg,setMsg] = useState("");const[refId,setRefId]=useState("");
  const [startedAt] = useState(()=>Date.now());
  useEffect(()=>{ const h=(e:Event)=>setKind((e as CustomEvent).detail==="pickup"?"pickup":"inquiry");
    window.addEventListener("dda-inquiry-kind",h); return ()=>window.removeEventListener("dda-inquiry-kind",h); },[]);
  const mailto = `mailto:digitaldenaustin@gmail.com?subject=${
    encodeURIComponent(`${kind==="pickup"?"Pickup request":"Question"}: ${title}`)}`;
  async function onSubmit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg("");
    const f = new FormData(e.currentTarget);
    const name = String(f.get("customer_name")||"").trim();
    const email = String(f.get("customer_email")||"").trim();
    if (String(f.get("website")||"")) { setState("done"); return; } // honeypot
    const phone = String(f.get("customer_phone") || "").trim(); if (!name || !validContact(email,phone)) {
      setState("error"); setMsg(t("inquiryRequired")); return; }
    if (Date.now()-startedAt < 3000) {
      setState("error"); setMsg(t("inquiryWait")); return; }
    const fp=`dda-inq-${productId}-${kind}-${email.toLowerCase()||phone}`;
    try { const last = Number(localStorage.getItem(fp)||0);
      if (Date.now()-last < 600000) { setState("error"); setMsg(t("inquiryWait")); return; }
    } catch {}
    const note = String(f.get("message")||"").trim();
    const id=crypto.randomUUID();setRefId(id);const payload = {id,
      product_id: UUID.test(productId) ? productId : null,
      customer_name: name.slice(0,200), customer_email: email ? email.slice(0,320) : null, contact_consent: f.get("contact_consent")==="yes",
      customer_phone: String(f.get("customer_phone")||"").trim() || null,
      preferred_time: kind==="pickup"
        ? String(f.get("preferred_time")||"").trim() || null : null,
      message: `[${kind==="pickup"?"Pickup request":"Inquiry"}] ${title} | id:${productId} | price:${price??"contact"} (/products/${slug}) ${sourceLabel()}${note?` — ${note}`:""}`.slice(0,2000),
      status: "new" };
    setState("sending");
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        const { error } = await sb.from("pickup_requests").insert(payload);
        if (!error) { try { localStorage.setItem(fp,String(Date.now())); } catch {}
        saveContactIfRemembered(f); trackConversion("inquiry_submit",{form:"inquiry"}); setState("done"); return; }
        setState("error"); setMsg(t("inquiryError")); return;
      }
    }
    setState("error"); setMsg(t("inquiryError"));
  }
  if(state==="done") return <RequestReceipt kind={kind} reference={refId} close={()=>setState("idle")}/>;
  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-3 border-t border-[var(--line)] pt-6">
      <h2 className="font-semibold tracking-tight">{t("inquiryTitle")}</h2>
      <p className="rounded-xl bg-[var(--surface-2)] p-3 text-sm font-medium">{title}{price?` · ${price}`:""}<span className="faint block font-normal">No account needed. Sending does not reserve the item — first come, first served.</span></p>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("inquiryTitle")}>
        {([["inquiry",t("inquiryTab")],["pickup",t("pickupTab")]] as const).map(([k,label])=>(
          <button key={k} type="button" onClick={()=>setKind(k)} aria-pressed={kind===k}
            className="min-h-[44px] rounded-[11px] border px-3 text-sm font-semibold"
            style={kind===k
              ? {background:"var(--text)",color:"var(--surface)",borderColor:"var(--text)"}
              : {borderColor:"var(--line-strong)",color:"var(--text-2)"}}>{label}</button>))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1"><span className="label">{t("yourName")} *</span>
          <input name="customer_name" maxLength={120} required autoComplete="name" className="input"/></label>
        <label className="grid gap-1"><span className="label">{t("email")}</span>
          <input name="customer_email" maxLength={200} type="email" autoComplete="email" className="input"/></label>
        <label className="grid gap-1"><span className="label">{t("phoneOptional")}</span>
          <input name="customer_phone" maxLength={40} type="tel" autoComplete="tel" className="input"/></label>
        {kind==="pickup" && (
          <label className="grid gap-1"><span className="label">{t("preferredTime")}</span>
            <input name="preferred_time" className="input" placeholder="Sat afternoon"/></label>)}
      </div>
      <label className="grid gap-1"><span className="label">{t("message")}</span>
        <textarea name="message" rows={3} maxLength={1500} className="input"
          placeholder={kind==="pickup"?t("pickupPlaceholder"):t("messagePlaceholder")}/></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"/>
      {state==="error" && <p className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]">
        {msg} <a className="underline" href={mailto}>digitaldenaustin@gmail.com</a></p>}
      <Exchange/>{kind==="pickup"&&<label className="flex gap-2 items-start text-sm"><input type="checkbox" required/>{lang==="es"?"Entiendo que la venta es final y acepto las reglas de intercambio.":"I understand the as-is sale terms and agree to the safe meetup rules."}</label>}<ContactConsent purpose="this inquiry" purposeEs="esta consulta" />
      <button disabled={state==="sending"} className="btn w-full disabled:opacity-60"
        style={{minHeight:52,fontSize:16}}>
        {state==="sending" ? t("sending") : kind==="pickup" ? t("sendPickup") : t("sendInquiry")}</button>
    </form>);
}
