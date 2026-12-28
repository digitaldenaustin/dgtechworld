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
    if(!sb){setMsg("Sign-in isn't available right now.");setBusy(false);return;}
    const { error } = await sb.auth.signInWithPassword({
      email:String(f.get("email")), password:String(f.get("password")) });
    if (error) { setMsg(error.message); setBusy(false); return; }
    window.location.href="/admin";
  }
  async function forgotPassword() {
    setMsg(""); setOk(false);
    if(!email.trim()){setMsg("Enter your admin email above first, then tap Forgot password.");return;}
    const sb=createClient();
    if(!sb){setMsg("Sign-in isn't available right now.");return;}
    setBusy(true);
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback`,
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
    {msg && <p className={`rounded-2xl p-3.5 text-sm font-medium ${ok?"bg-[var(--success-soft)] text-[var(--success)]":"bg-[var(--danger-soft)] text-[var(--danger)]"}`}>{msg}</p>}
    <button disabled={busy} className="btn w-full" style={{minHeight:52}}>
      {busy?"Working…":"Sign in"}</button>
    <button type="button" onClick={forgotPassword} disabled={busy}
      className="justify-self-center py-1 font-semibold text-[var(--brand)] disabled:text-[var(--text-2)]">
      Forgot password?</button>
    <p className="text-sm text-[var(--text-3)]">Only the owner account can access the dashboard.</p>
  </form>);
}
