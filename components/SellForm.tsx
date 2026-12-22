"use client";
import {sourceLabel} from "@/lib/acquisition";
import { useState } from "react"; import { ContactConsent, saveContactIfRemembered } from "./ContactConsent";
import { trackConversion } from "@/lib/analytics";
import { useLang } from "./Language";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
export function SellForm() { const {t}=useLang();
  const [state,setState]=useState<"idle"|"sending"|"done"|"error">("idle");
  const [msg,setMsg]=useState(""); const [photos,setPhotos]=useState<File[]>([]);
  const [refId,setRefId]=useState("");
  const [startedAt]=useState(()=>Date.now());
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setState("sending"); setMsg("");
    const f = new FormData(e.currentTarget);
    const askingDollars = f.get("asking_price") ? Number(f.get("asking_price")) : null;
    const payload = {
      id:crypto.randomUUID(),
      customer_name:String(f.get("customer_name")||"").trim(),
      customer_email:String(f.get("customer_email")||"").trim()||null,contact_consent:f.get("contact_consent")==="yes",
      customer_phone:String(f.get("customer_phone")||"").trim() || null,
      device_type:String(f.get("device_type")||"Other"),
      brand:String(f.get("brand")||"").trim() || null,
      model:String(f.get("model")||"").trim(),
      storage:String(f.get("storage")||"").trim() || null,
      carrier:String(f.get("carrier")||"").trim() || null,
      condition:String(f.get("condition")||"Good"),
      defects:String(f.get("defects")||"").trim() || null,
      included_accessories:String(f.get("included")||"").trim() || null,
      details:[sourceLabel(),f.get("zip") && "ZIP "+f.get("zip"),f.get("availability") && "Meet "+f.get("availability"),
        String(f.get("details")||"").trim()].filter(Boolean).join(" · ") || null,
      asking_price_cents: askingDollars == null || Number.isNaN(askingDollars) ? null : Math.round(askingDollars * 100),
      status:"new" };
    if (!payload.model || !payload.customer_name || (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.customer_email || "") && (payload.customer_phone || "").replace(/\D/g, "").length < 10)) { setState("error"); setMsg("Name, email and exact model are required."); return; }
    if (String(f.get("website")||"")) { setState("done"); setMsg("Submission received."); return; }
    if (Date.now()-startedAt < 3000) { setState("error"); setMsg("Please take a moment to review, then submit again."); return; }
    try { const last=Number(localStorage.getItem("dda-sell-last")||0); if (Date.now()-last < 60000) { setState("error"); setMsg("Please wait a minute between submissions, or email us."); return; } } catch {}
    const ALLOWED=["image/jpeg","image/png","image/webp","image/heic","image/heif"];
    if (photos.length>6) { setState("error"); setMsg("Maximum 6 photos."); return; }
    for (const file of photos) {
      if (!ALLOWED.includes(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) { setState("error"); setMsg(`"${file.name}" is not a supported image (JPG/PNG/WebP/HEIC).`); return; }
      if (file.size>5*1024*1024) { setState("error"); setMsg(`"${file.name}" is over 5MB. Please use a smaller photo.`); return; }
    }
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        const photoPaths: string[] = [];
        if (photos.length) {
          const folder = crypto.randomUUID();
          for (const [i,file] of photos.entries()) {
            const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
            const path=`sell/${folder}/photo-${i+1}.${ext}`;
            const { error: upErr } = await sb.storage.from("sell-submissions").upload(path,file,{contentType:file.type||undefined});
            if (upErr) { setState("error"); setMsg(`Photo upload failed (${upErr.message}). Submit without photos or email them instead.`); return; }
            photoPaths.push(path);
          }
        }
        const { error } = await sb.from("sell_submissions").insert({...payload, photo_urls:photoPaths});
        try { localStorage.setItem("dda-sell-last",String(Date.now())); } catch {}
        if (!error) { saveContactIfRemembered(f); trackConversion("sell_submit",{form:"sell"}); setRefId(payload.id); setState("done"); setMsg("We received your device details and will reply with a local offer if it fits. A confirmation email is on its way."); return; }
        setState("error"); setMsg(`Could not submit (${error.message}). Please email us instead.`); return;
      }
    }
    try { const key="dda-sell-submissions"; const prev=JSON.parse(localStorage.getItem(key)||"[]"); localStorage.setItem(key, JSON.stringify([...prev,{...payload,photos:photos.map(x=>x.name),at:new Date().toISOString()}])); } catch {}
    setRefId(payload.id); setState("done"); setMsg("Saved in this browser (database not connected yet). Please text, call, or email us so we can respond.");
  }
  const mailto = "mailto:digitaldenaustin@gmail.com?subject="+encodeURIComponent("Device submission"+(refId?" "+refId:""));
  if (state==="done") return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Request received">
      <div className="card w-full max-w-md p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-4xl font-bold text-white" aria-hidden="true">✓</div>
        <h2 className="mt-4 text-2xl font-semibold">Request received</h2>
        <p className="mt-3 text-[var(--text-2)]">{msg}</p>
        {refId && <p className="mt-3 break-all text-sm text-[var(--text-3)]">Reference: {refId}</p>}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <a href="sms:+15125937387" className="btn justify-center">Text</a>
          <a href="tel:+15125937387" className="btn justify-center">Call</a>
          <a href={mailto} className="btn justify-center">Email (or phone below)</a>
          <a href="/" className="btn justify-center">Continue</a><button type="button" className="btn justify-center" onClick={()=>setState("idle")}>Close</button>
        </div>
      </div>
    </div>);
  return (
    <form onSubmit={onSubmit} className="card mt-9 grid gap-4 p-7 md:p-10">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1"><span className="label">Device type *</span><select name="device_type" className="input" required>{["Phone","Tablet","Laptop","Gaming console","Camera","Watch / wearable","VR headset","Drone","Audio","Other"].map(t=><option key={t}>{t}</option>)}</select></label>
        <label className="grid gap-1"><span className="label">Brand</span><input name="brand" className="input" placeholder="Apple, Sony, Samsung…"/></label>
        <label className="grid gap-1"><span className="label">Exact model *</span><input name="model" required className="input" placeholder="iPhone 15 Pro Max"/></label>
        <label className="grid gap-1"><span className="label">Storage / specs</span><input name="storage" className="input" placeholder="256GB"/></label>
        <label className="grid gap-1"><span className="label">Carrier / unlocked?</span><input name="carrier" className="input" placeholder="Factory unlocked"/></label>
        <label className="grid gap-1"><span className="label">Condition</span><select name="condition" className="input"><option>Excellent</option><option>Good</option><option>Fair</option><option>Defective / parts</option></select></label>
        <label className="grid gap-1"><span className="label">Asking price (USD)</span><input name="asking_price" type="number" min="0" className="input" placeholder="400"/></label>
      </div>
      <label className="grid gap-1"><span className="label">Defects / issues (be honest)</span><textarea name="defects" rows={3} className="input" placeholder="Scratches, battery %, repairs…"/></label>
      <details className="rounded-2xl border border-[var(--border)] p-4"><summary className="cursor-pointer font-semibold">{t("optionalDetails")}</summary><div className="mt-4 grid gap-4"><label className="grid gap-1"><span className="label">What is included</span><input name="included" className="input" placeholder="Box, charger, controller…"/></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Pickup ZIP (optional)<input name="zip" pattern="[0-9]{5}" maxLength={5} inputMode="numeric" className="input"/></label>
        <label>When can you meet? (optional)<input name="availability" maxLength={100} placeholder="Saturday afternoon" className="input"/></label>
      </div>
      <p className="muted text-sm">Show the front, back, accessories and any damage. Hide personal details and serial numbers.</p>
      <label className="grid gap-1"><span className="label">Photos</span><input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple className="input" onChange={e=>setPhotos(Array.from(e.target.files??[]).slice(0,6))}/>{photos.length>0 && <span className="text-sm text-[var(--text-3)]">{photos.map(f=>f.name).join(", ")}</span>}<span className="text-xs text-[var(--text-3)]">Up to 6 photos, 5MB each. Photos are stored privately and only seen by DigitalDen.</span></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" placeholder="Leave blank"/>
      <label className="grid gap-1"><span className="label">Anything else we should know?</span><textarea name="details" maxLength={4750} rows={2} className="input" placeholder="Purchase date, warranty, repairs, financing status…"/></label>
      </div></details><div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1"><span className="label">Your name *</span><input name="customer_name" required autoComplete="name" className="input"/></label>
        <label className="grid gap-1"><span className="label">Email (or phone) *</span><input name="customer_email" type="email" autoComplete="email" className="input"/></label>
        <label className="grid gap-1"><span className="label">Phone (optional)</span><input name="customer_phone" type="tel" autoComplete="tel" className="input"/></label>
      </div>
      {state==="error" && <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{msg}</p>}
      <ContactConsent purpose="selling your device" purposeEs="la venta de tu dispositivo" />
      <button disabled={state==="sending"} className="btn justify-center py-4 disabled:opacity-60">{state==="sending"?"Sending…":"Submit device"}</button>
      <p className="text-center text-sm text-[var(--text-3)]">Prefer email?{" "}<a className="font-bold text-[var(--brand)]" href={mailto}>digitaldenaustin@gmail.com</a></p>
    </form>);
}
