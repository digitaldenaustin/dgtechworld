"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
export function SupabaseLogin() {
  const [email,setEmail]=useState("");
  const [msg,setMsg]=useState(""); const [ok,setOk]=useState(false);
  const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg(""); setOk(false);
    const f=new FormData(e.currentTarget);
    const sb=createClient();
    if(!sb){setMsg("Supabase is not configured.");setBusy(false);return;}
    const { error } = await sb.auth.signInWithPassword({
      email:String(f.get("email")), password:String(f.get("password")) });
    if (error) { setMsg(error.message); setBusy(false); return; }
    window.location.href="/admin";
  }
  async function forgotPassword() {
    setMsg(""); setOk(false);
    if(!email.trim()){setMsg("Enter your admin email above first, then tap Forgot password.");return;}
    const sb=createClient();
    if(!sb){setMsg("Supabase is not configured.");return;}
    setBusy(true);
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/set-password`,
    });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setOk(true);
    setMsg("If that email has an admin account, a password reset link is on its way. Open it on this device to set a new password.");
  }
  return (<form onSubmit={submit} className="mt-5 grid gap-3">
    <input name="email" type="email" required className="input" placeholder="Admin email"
      autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)}/>
    <input name="password" type="password" required className="input" placeholder="Password"
      autoComplete="current-password"/>
    {msg && <p className={`rounded-xl p-3 font-bold ${ok?"bg-emerald-50 text-emerald-700":"bg-red-50 text-red-700"}`}>{msg}</p>}
    <button disabled={busy} className="btn justify-center py-3 disabled:opacity-60">
      {busy?"Working…":"Sign in"}</button>
    <button type="button" onClick={forgotPassword} disabled={busy}
      className="justify-self-center font-bold text-blue-700 underline disabled:opacity-60">
      Forgot password?</button>
    <p className="text-sm text-slate-500">Only allowlisted admin emails can access the dashboard.</p>
  </form>);
}
