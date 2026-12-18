"use client";
import { useState } from "react";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
export function SellForm() {
  const [state,setState]=useState<"idle"|"sending"|"done"|"error">("idle");
  const [msg,setMsg]=useState(""); const [photos,setPhotos]=useState<File[]>([]);
  const [startedAt]=useState(()=>Date.now());
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setState("sending"); setMsg("");
    const f = new FormData(e.currentTarget);
    // Clean sell_submissions schema (migration 003); asking_price_cents is integer CENTS.
    const askingDollars = f.get("asking_price") ? Number(f.get("asking_price")) : null;
    const payload = {
      customer_name:String(f.get("customer_name")||"").trim(),
      customer_email:String(f.get("customer_email")||"").trim(),
      customer_phone:String(f.get("customer_phone")||"").trim() || null,
      device_type:String(f.get("device_type")||"Other"),
      brand:String(f.get("brand")||"").trim() || null,
      model:String(f.get("model")||"").trim(),
      storage:String(f.get("storage")||"").trim() || null,
      carrier:String(f.get("carrier")||"").trim() || null,
      condition:String(f.get("condition")||"Good"),
      defects:String(f.get("defects")||"").trim() || null,
      included_accessories:String(f.get("included")||"").trim() || null,
      details:String(f.get("details")||"").trim() || null,
      asking_price_cents: askingDollars == null || Number.isNaN(askingDollars)
        ? null : Math.round(askingDollars * 100),
      status:"new" };
    if (!payload.model || !payload.customer_name || !payload.customer_email) {
      setState("error"); setMsg("Name, email and exact model are required."); return; }
    // Abuse protection: honeypot + minimum fill time + client cooldown.
    if (String(f.get("website")||"")) { setState("done"); setMsg("Submission received."); return; }
    if (Date.now()-startedAt < 3000) {
      setState("error"); setMsg("Please take a moment to review, then submit again."); return; }
    try { const last=Number(localStorage.getItem("dda-sell-last")||0);
      if (Date.now()-last < 60000) { setState("error");
        setMsg("Please wait a minute between submissions, or email us."); return; } } catch {}
    // Photo validation: max 6, 5MB each, images only (mirrors bucket limits).
    const ALLOWED=["image/jpeg","image/png","image/webp","image/heic","image/heif"];
    if (photos.length>6) { setState("error"); setMsg("Maximum 6 photos."); return; }
    for (const file of photos) {
      if (!ALLOWED.includes(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
        setState("error"); setMsg(`"${file.name}" is not a supported image (JPG/PNG/WebP/HEIC).`); return; }
      if (file.size>5*1024*1024) { setState("error");
        setMsg(`"${file.name}" is over 5MB. Please use a smaller photo.`); return; }
    }
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        // Upload to PRIVATE sell-submissions bucket first (random UUID folder,
        // storage RLS restricts anon inserts to sell/<uuid>/<file>.<ext>).
        const photoPaths: string[] = [];
        if (photos.length) {
          const folder = crypto.randomUUID();
          for (const [i,file] of photos.entries()) {
            const ext=(file.name.split(".").pop()||"jpg").toLowerCase()
              .replace(/[^a-z0-9]/g,"")||"jpg";
            const path=`sell/${folder}/photo-${i+1}.${ext}`;
            const { error: upErr } = await sb.storage
              .from("sell-submissions").upload(path,file,{contentType:file.type||undefined});
            if (upErr) { setState("error");
              setMsg(`Photo upload failed (${upErr.message}). Submit without photos or email them instead.`); return; }
            photoPaths.push(path);
          }
        }
        const { error } = await sb.from("sell_submissions")
          .insert({...payload, photo_urls:photoPaths});
        try { localStorage.setItem("dda-sell-last",String(Date.now())); } catch {}
        if (!error) { setState("done");
          setMsg("Submission received. We will reply with a local offer if it fits."); return; }
        setState("error"); setMsg(`Could not submit (${error.message}). Please email us instead.`); return;
      }
    }
    // Local dev fallback: store locally + offer mailto with prefilled details.
    try { const key="dda-sell-submissions";
      const prev=JSON.parse(localStorage.getItem(key)||"[]");
      localStorage.setItem(key, JSON.stringify([...prev,{...payload,photos:photos.map(x=>x.name),at:new Date().toISOString()}]));
    } catch {}
    setState("done");
    setMsg("Saved in this browser (database not connected yet). Tap below to email the same details so we can respond.");
  }
  const mailto = "mailto:digitaldenaustin@gmail.com?subject="+encodeURIComponent("Device submission");
  if (state==="done") return <div className="card mt-9 p-7">
    <h2 className="text-2xl font-semibold">Thanks — submission noted.</h2>
    <p className="mt-3 text-[var(--text-2)]">{msg}</p>
    <a href={mailto} className="btn mt-5">Email device details</a></div>;
  return (
    <form onSubmit={onSubmit} className="card mt-9 grid gap-4 p-7 md:p-10">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1"><span className="label">Device type *</span>
          <select name="device_type" className="input" required>
            {["Phone","Tablet","Laptop","Gaming console","Camera","Watch / wearable","VR headset","Drone","Audio","Other"].map(t=><option key={t}>{t}</option>)}
          </select></label>
        <label className="grid gap-1"><span className="label">Brand</span>
          <input name="brand" className="input" placeholder="Apple, Sony, Samsung…"/></label>
        <label className="grid gap-1"><span className="label">Exact model *</span>
          <input name="model" required className="input" placeholder="iPhone 15 Pro Max"/></label>
        <label className="grid gap-1"><span className="label">Storage / specs</span>
          <input name="storage" className="input" placeholder="256GB"/></label>
        <label className="grid gap-1"><span className="label">Carrier / unlocked?</span>
          <input name="carrier" className="input" placeholder="Factory unlocked"/></label>
        <label className="grid gap-1"><span className="label">Condition</span>
          <select name="condition" className="input">
            <option>Excellent</option><option>Good</option><option>Fair</option><option>Defective / parts</option>
          </select></label>
        <label className="grid gap-1"><span className="label">Asking price (USD)</span>
          <input name="asking_price" type="number" min="0" className="input" placeholder="400"/></label>
      </div>
      <label className="grid gap-1"><span className="label">Defects / issues (be honest)</span>
        <textarea name="defects" rows={3} className="input" placeholder="Scratches, battery %, repairs…"/></label>
      <label className="grid gap-1"><span className="label">What is included</span>
        <input name="included" className="input" placeholder="Box, charger, controller…"/></label>
      <label className="grid gap-1"><span className="label">Photos</span>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple className="input"
          onChange={e=>setPhotos(Array.from(e.target.files??[]).slice(0,6))}/>
        {photos.length>0 && <span className="text-sm text-[var(--text-3)]">{photos.map(f=>f.name).join(", ")}</span>}
        <span className="text-xs text-[var(--text-3)]">Up to 6 photos, 5MB each. Photos are stored privately and only seen by Digital Den Austin.</span></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
        className="hidden" placeholder="Leave blank"/>
      <label className="grid gap-1"><span className="label">Anything else we should know?</span>
        <textarea name="details" rows={2} className="input" placeholder="Purchase date, warranty, repairs, financing status…"/></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1"><span className="label">Your name *</span>
          <input name="customer_name" required autoComplete="name" className="input"/></label>
        <label className="grid gap-1"><span className="label">Email *</span>
          <input name="customer_email" type="email" required autoComplete="email" className="input"/></label>
        <label className="grid gap-1"><span className="label">Phone (optional)</span>
          <input name="customer_phone" type="tel" autoComplete="tel" className="input"/></label>
      </div>
      {state==="error" && <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{msg}</p>}
      <button disabled={state==="sending"} className="btn justify-center py-4 disabled:opacity-60">
        {state==="sending"?"Sending…":"Submit device"}</button>
      <p className="text-center text-sm text-[var(--text-3)]">Prefer email?{" "}
        <a className="font-bold text-[var(--brand)]" href={mailto}>digitaldenaustin@gmail.com</a></p>
    </form>);
}
