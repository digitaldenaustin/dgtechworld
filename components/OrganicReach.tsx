"use client";
import {useState} from "react";
import {channels,channelCounts} from "@/lib/acquisition";
import type {Inquiry} from "@/lib/types";

export function OrganicReach({inquiries}:{inquiries:Inquiry[]}){
  const [feedback,notify]=useState("");
  async function copy(text:string){
    try {await navigator.clipboard.writeText(text);notify("Copied");}
    catch {notify("Select and copy the text above.");}
  }
  const [source,select]=useState("facebook");
  const [seller,setSeller]=useState(true);
  const [es,spanish]=useState(false);
  const link="https://dgtechworld.com/"+(seller?"sell":"inventory")+"?utm_source="+source+"&utm_medium=organic&utm_campaign=local";
  const caption=seller
    ?es?"¿Vendes tu teléfono o consola en Austin? Envíanos el modelo, fotos y el precio que buscas. Pago en efectivo después de la inspección si llegamos a un acuerdo."
      :"Selling a phone or console around Austin? Send the model, photos and your asking price. Cash after inspection if we agree on a deal."
    :es?"Compra tecnología usada en Austin. Mira fotos reales y prueba el artículo antes de pagar. Recogida local, solo efectivo."
      :"Shop pre-owned tech around Austin. See exact-item photos and test before paying. Local pickup, cash only.";
  return <section className="card grid gap-3 p-5">
    <h2 className="font-bold">Organic reach · buyer and seller inquiries</h2>
    <p className="muted text-sm">Loaded inquiries by tagged link. Counts include repeat visitors and are not verified sales.</p>
    {Array.from(channelCounts(inquiries),([name,v])=><div className="text-sm" key={name}>
      <b className="capitalize">{name}</b> · {v.buyer} buying · {v.seller} selling
    </div>)}
    <div className="grid gap-2 sm:grid-cols-3">
      <select aria-label="Link source" className="input" value={source} onChange={e=>select(e.target.value)}>
        {channels.map(c=><option key={c}>{c}</option>)}
      </select>
      <select aria-label="Audience" className="input" value={seller?"sell":"shop"} onChange={e=>setSeller(e.target.value==="sell")}>
        <option value="sell">Find sellers</option><option value="shop">Find buyers</option>
      </select>
      <select className="input" aria-label="Draft language" value={es?"es":"en"} onChange={e=>spanish(e.target.value==="es")}>
        <option value="en">English</option><option value="es">Español</option>
      </select>
    </div>
    <textarea className="input" rows={6} aria-label="Organic draft" readOnly value={caption+"\n"+link+"\n(512) 593-7387"}/>
    <div className="flex flex-wrap gap-2">
      <button className="btn" type="button" onClick={()=>copy(caption+"\n"+link+"\n(512) 593-7387")}>Copy draft</button>
      <button className="btn-ghost" type="button" onClick={()=>copy(link)}>Copy link</button>
      <span role="status">{feedback}</span>
    </div>
    <p className="muted text-sm">Share manually after review. Nothing posts automatically.</p>
  </section>;
}
