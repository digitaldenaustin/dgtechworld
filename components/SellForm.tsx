"use client";
import { useState } from "react";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
export function SellForm() {
  const [state,setState]=useState<"idle"|"sending"|"done"|"error">("idle");
  const [msg,setMsg]=useState(""); const [photos,setPhotos]=useState<string[]>([]);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setState("sending"); setMsg("");
    const f = new FormData(e.currentTarget);
    const payload = { brand:String(f.get("brand")||""), model:String(f.get("model")||""),
      storage:String(f.get("storage")||""), carrier:String(f.get("carrier")||""),
      condition:String(f.get("condition")||""), defects:String(f.get("defects")||""),
      included:String(f.get("included")||""),
      asking_price: f.get("asking_price")?Number(f.get("asking_price")):null,
      contact_name:String(f.get("contact_name")||""),
      contact_value:String(f.get("contact_value")||"") };
    if (!payload.model || !payload.contact_value) {
      setState("error"); setMsg("Model and contact info are required."); return; }
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        const { error } = await sb.from("sell_submissions").insert(payload);
        if (!error) { setState("done");
          setMsg("Submission received. We will reply with a local offer if it fits."); return; }
        setState("error"); setMsg(`Could not submit (${error.message}). Please email us instead.`); return;
      }
    }
    // Local dev fallback: store locally + offer mailto with prefilled details.
    try { const key="dda-sell-submissions";
      const prev=JSON.parse(localStorage.getItem(key)||"[]");
      localStorage.setItem(key, JSON.stringify([...prev,{...payload,photos:photos.length,at:new Date().toISOString()}]));
    } catch {}
    setState("done");
    setMsg("Saved in this browser (database not connected yet). Tap below to email the same details so we can respond.");
  }
  const mailto = "mailto:digitaldenaustin@gmail.com?subject="+encodeURIComponent("Device submission");
  if (state==="done") return <div className="card mt-9 p-7">
    <h2 className="text-2xl font-black">Thanks — submission noted.</h2>
    <p className="mt-3 text-slate-600">{msg}</p>
    <a href={mailto} className="btn mt-5">Email device details</a></div>;
  return (
    <form onSubmit={onSubmit} className="card mt-9 grid gap-4 p-7 md:p-10">
      <div className="grid gap-4 sm:grid-cols-2">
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
        <input type="file" accept="image/*" multiple className="input"
          onChange={e=>setPhotos(Array.from(e.target.files??[]).map(f=>f.name))}/>
        {photos.length>0 && <span className="text-sm text-slate-500">{photos.join(", ")}</span>}
        <span className="text-xs text-slate-500">Photo upload activates when the database is connected; for now attach photos to your email.</span></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1"><span className="label">Your name</span>
          <input name="contact_name" className="input"/></label>
        <label className="grid gap-1"><span className="label">Email or phone *</span>
          <input name="contact_value" required className="input"/></label>
      </div>
      {state==="error" && <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{msg}</p>}
      <button disabled={state==="sending"} className="btn justify-center py-4 disabled:opacity-60">
        {state==="sending"?"Sending…":"Submit device"}</button>
      <p className="text-center text-sm text-slate-500">Prefer email?{" "}
        <a className="font-bold text-blue-600" href={mailto}>digitaldenaustin@gmail.com</a></p>
    </form>);
}
