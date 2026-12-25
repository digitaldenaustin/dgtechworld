"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "./Language";
const KEY="dg-contact-v1";
type Saved={name?:string;email?:string;phone?:string};
export function saveContactIfRemembered(fd:FormData){
  try{ if(!fd.get("remember_contact")) return;
    const v:Saved={name:String(fd.get("name")||fd.get("customer_name")||""),email:String(fd.get("email")||fd.get("customer_email")||fd.get("contact")||""),phone:String(fd.get("phone")||fd.get("customer_phone")||"")};
    if(v.name||v.email||v.phone) localStorage.setItem(KEY,JSON.stringify(v));
  }catch{}
}
export function ContactConsent({purpose,purposeEs}:{purpose:string;purposeEs?:string}){
  const {lang}=useLang(); const es=lang==="es"; const ref=useRef<HTMLDivElement>(null);
  const [saved,setSaved]=useState<Saved|null>(null); const [msg,setMsg]=useState("");
  useEffect(()=>{try{const s=localStorage.getItem(KEY); if(s) setSaved(JSON.parse(s));}catch{}},[]);
  const prefill=()=>{ const form=ref.current?.closest("form"); if(!form||!saved) return;
    const set=(names:string[],val?:string)=>{ if(!val) return; for(const n of names){const el=form.elements.namedItem(n) as HTMLInputElement|null; if(el){el.value=val; el.dispatchEvent(new Event("input",{bubbles:true})); break;}} };
    set(["name","customer_name"],saved.name); set(["email","customer_email","contact"],saved.email); set(["phone","customer_phone"],saved.phone);
    setMsg(es?"Datos guardados aplicados. Revísalos antes de enviar.":"Saved contact info applied. Please review it before submitting."); };
  const clear=()=>{try{localStorage.removeItem(KEY);}catch{} setSaved(null); setMsg(es?"Datos guardados borrados de este dispositivo.":"Saved contact info cleared from this device.");};
  return <div ref={ref} className="grid gap-3">
    {saved && <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={prefill} className="btn btn-ghost btn-sm">{es?"Usar mis datos guardados":"Use my saved contact info"}</button>
      <button type="button" onClick={clear} className="text-sm underline">{es?"Borrar datos guardados":"Clear saved info"}</button></div>}
    {msg && <p role="status" className="text-sm">{msg}</p>}
    <label className="flex items-start gap-2 text-sm">
      <input required type="checkbox" name="contact_consent" value="yes" className="mt-1" />
      <span>{es?`Acepto que DigitalDen me contacte sobre ${purposeEs||purpose} por el método que elegí. No es consentimiento para mensajes de marketing.`:`I agree DigitalDen may contact me about ${purpose} using the method I selected. This is not consent to marketing messages.`}</span></label>
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name="remember_contact" value="yes" className="mt-1" />
      <span>{es?"Recordar mi nombre, correo y teléfono en este dispositivo para rellenar formularios más rápido (opcional).":"Remember my name, email, and phone on this device to prefill forms faster (optional)."}</span></label>
  </div>;
}
