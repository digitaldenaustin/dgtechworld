"use client";
import { useState, type FormEvent } from "react";
import { useLang } from "./Language";
import { createClient } from "@/lib/supabase/client";

export function DeviceRequestForm({search="", maxPrice="",defaultOpen=false}:{search?:string;maxPrice?:string;defaultOpen?:boolean}) {
  const es = useLang().lang === "es";
  const [state,setState] = useState<"idle"|"busy"|"done"|"error">("idle");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state==="busy") return;
    const data = new FormData(event.currentTarget);
    const field = (key:string)=>String(data.get(key)??"").trim();
    setState("busy");
    try {
      const sb = createClient();
      if (!sb || field("company")) throw Error();
      const {error} = await sb.rpc("request_device",{
        model:field("model"), budget:Math.round(Number(field("budget"))*100),
        email:field("email"), first_name:field("name"), area:field("zip"),
        consented:data.has("consent")
      });
      setState(error?"error":"done");
    } catch { setState("error"); }
  }
  return <details className="card mt-6 p-4 sm:p-6" open={defaultOpen}>
    <summary className="cursor-pointer font-semibold text-[var(--brand)]">
      {es?"¿No lo encuentras? Solicita un dispositivo":"Can’t find it? Request a device"}
    </summary>
    {state==="done" ? <p role="status" className="mt-4">{es?"Gracias. Si encontramos una opción, podremos contactarte por correo. No es una reserva.":"Thanks. We may email you if we find a match. This isn’t a reservation."}</p> :
    <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <p className="muted sm:col-span-2">{es?"Recogida en el área de Austin. Sin depósito ni reserva.":"Austin-area pickup. No deposit or reservation."}</p>
      <label>{es?"Modelo y capacidad":"Model and storage"}
        <input required minLength={2} maxLength={96} name="model" defaultValue={search.slice(0,96)} className="input" placeholder="iPhone 16 Pro 256GB"/></label>
      <label>{es?"Presupuesto máximo ($)":"Maximum budget ($)"}
        <input required name="budget" type="number" step="0.01" min="0.01" max="100000" inputMode="decimal" defaultValue={maxPrice} className="input"/></label>
      <label>{es?"Nombre":"First name"}<input required name="name" autoComplete="given-name" maxLength={60} className="input"/></label>
      <label>{es?"Código postal":"ZIP code"}<input required name="zip" autoComplete="postal-code" pattern="[0-9]{5}" maxLength={5} inputMode="numeric" className="input"/></label>
      <label className="sm:col-span-2">{es?"Correo electrónico":"Email"}<input required type="email" name="email" maxLength={254} autoComplete="email" className="input"/></label>
      <input hidden name="company" autoComplete="off"/>
      <label className="sm:col-span-2"><input type="checkbox" name="consent" required/> {es?"Acepto recibir correos solo sobre esta solicitud.":"Email me about this request only."}</label>
      {state==="error"&&<p role="alert" className="sm:col-span-2">{es?"No se pudo confirmar. Inténtalo de nuevo o llama al":"Couldn’t confirm. Try again or call"} <a href="tel:+15125937387">(512) 593-7387</a>.</p>}
      <button className="btn" disabled={state==="busy"}>{state==="busy"?"…":es?"Enviar solicitud":"Send request"}</button>
    </form>}
  </details>;
}
