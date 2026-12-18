"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
export function SupabaseLogin() {
  const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg("");
    const f=new FormData(e.currentTarget);
    const sb=createClient();
    if(!sb){setMsg("Supabase is not configured.");setBusy(false);return;}
    const { error } = await sb.auth.signInWithPassword({
      email:String(f.get("email")), password:String(f.get("password")) });
    if (error) { setMsg(error.message); setBusy(false); return; }
    window.location.href="/admin";
  }
  return (<form onSubmit={submit} className="mt-5 grid gap-3">
    <input name="email" type="email" required className="input" placeholder="Admin email"/>
    <input name="password" type="password" required className="input" placeholder="Password"/>
    {msg && <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{msg}</p>}
    <button disabled={busy} className="btn justify-center py-3 disabled:opacity-60">
      {busy?"Signing in…":"Sign in"}</button>
    <p className="text-sm text-slate-500">Only allowlisted admin emails can access the dashboard.</p>
  </form>);
}
