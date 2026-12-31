"use client";
import {useEffect,useRef} from "react";
import {CONTACT,smsLink} from "@/lib/brand";
import {useLang} from "./Language";

export function RequestReceipt({kind,reference,when,close}:{
  kind:"pickup"|"inquiry"|"device"|"sell";reference:string;when?:string;close:()=>void
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const es=useLang().lang==="es";
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  const subject=(es?"Mi solicitud ":"My request ")+reference;
  const title={
    pickup:es?"Recibimos tu solicitud":"We got your request",
    inquiry:es?"Pregunta recibida":"Question received",
    sell:es?"Datos recibidos":"Device submitted for review",
    device:es?"Ya estás en la lista":"You’re on the list"
  }[kind];
  return <dialog ref={dialog} onCancel={close} aria-labelledby="receipt-title"
    className="m-auto w-[92vw] max-w-sm rounded-3xl bg-white p-6 text-center text-slate-900 shadow-xl backdrop:bg-black/60">
    <div aria-hidden className="text-3xl text-green-700">✓</div>
    <h2 id="receipt-title" className="my-2 text-xl font-bold">{title}</h2>
    {kind==="pickup"&&<p>{when&&<strong className="mb-1 block">{when}</strong>}{es?"Te escribiremos para confirmar la hora y el lugar. Espera nuestra confirmación antes de salir.":"We’ll contact you to confirm the time and place. Please wait for that before heading out."}</p>}
    <p className="my-3 break-all text-sm text-slate-600">{es?"Referencia":"Reference"} · {reference.slice(0,8).toUpperCase()}</p>
    <p className="font-semibold">{es?"¿Quieres una respuesta más rápida?":"Need a faster response?"}</p>
    <p>{CONTACT.phoneDisplay}</p>
    <div className="my-4 grid grid-cols-2 gap-2">
      <a className="btn" href={smsLink(subject)}>{es?"Mensaje":"Text"}</a>
      <a className="btn" href={CONTACT.tel}>{es?"Llamar":"Call"}</a>
      <a className="btn-ghost col-span-2" href={CONTACT.mailto+"?subject="+encodeURIComponent(subject)}>{es?"Correo":"Email"}</a>
      <a className="btn-ghost col-span-2" href="/inventory">{es?"Ver inventario":"Continue shopping"}</a>
    </div>
    <button type="button" className="min-h-11 px-6 underline" onClick={close}>{es?"Cerrar":"Close"}</button>
  </dialog>;
}
