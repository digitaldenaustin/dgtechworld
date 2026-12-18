import { devLogin } from "../actions";
import { supabaseConfigured } from "@/lib/supabase/server";
import { SupabaseLogin } from "@/components/SupabaseLogin";
export const dynamic = "force-dynamic";
export default async function LoginPage({ searchParams }:
  { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const configured = supabaseConfigured();
  const isDev = process.env.NODE_ENV === "development";
  return (<div className="container" style={{ paddingTop: "10dvh", paddingBottom: 72 }}>
    <div className="card mx-auto max-w-md p-7 md:p-9">
      <span className="grid h-12 w-12 place-items-center rounded-[13px] text-lg font-bold text-white"
        style={{ background: "linear-gradient(145deg,#2563eb,#1e40af)" }}>D</span>
      <h1 className="mt-5 text-[26px] font-bold tracking-tight">Welcome back</h1>
      <p className="muted mt-1.5 text-[15px]">Sign in to Digital Den OS.</p>
      {error === "bad-passcode" && <p className="mt-4 rounded-2xl bg-[var(--danger-soft)] p-3.5 text-sm font-medium text-[var(--danger)]">
        That passcode wasn&apos;t right. Try again.</p>}
      {error === "not-configured" && isDev && <p className="mt-4 rounded-2xl bg-[var(--warning-soft)] p-3.5 text-sm font-medium text-[var(--warning)]">
        Dev passcode is not configured on the server.</p>}
      {configured ? <SupabaseLogin /> : isDev ? (<>
        <p className="muted mt-4 text-sm">Development sign-in — enter the passcode from your local environment.</p>
        <form action={devLogin} className="mt-4 grid gap-3">
          <input name="passcode" type="password" required className="input"
            placeholder="Dev passcode" autoComplete="current-password" />
          <button className="btn w-full" style={{ minHeight: 52 }}>Sign in</button>
        </form></>)
        : <p className="muted mt-4 text-sm">Sign-in isn&apos;t available yet. Please contact the owner.</p>}
    </div></div>);
}
