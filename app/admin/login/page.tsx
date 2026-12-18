import { devLogin } from "../actions";
import { supabaseConfigured } from "@/lib/supabase/server";
import { SupabaseLogin } from "@/components/SupabaseLogin";
export const dynamic = "force-dynamic";
export default async function LoginPage({ searchParams }:
  { searchParams: Promise<{error?:string}> }) {
  const { error } = await searchParams;
  const configured = supabaseConfigured();
  return (<div className="container py-16"><div className="card mx-auto max-w-md p-8">
    <h1 className="text-3xl font-black">Admin login</h1>
    {error==="bad-passcode" && <p className="mt-4 rounded-xl bg-red-50 p-3 font-bold text-red-700">Incorrect passcode.</p>}
    {error==="not-configured" && <p className="mt-4 rounded-xl bg-amber-50 p-3 font-bold text-amber-800">
      Dev passcode is not configured on the server.</p>}
    {configured ? <SupabaseLogin/> : (<>
      <p className="mt-3 text-slate-600">Local development mode. Enter the
        <code className="mx-1 rounded bg-slate-100 px-1">ADMIN_DEV_PASSCODE</code>
        from your local environment.</p>
      <form action={devLogin} className="mt-5 grid gap-3">
        <input name="passcode" type="password" required className="input"
          placeholder="Dev passcode" autoComplete="current-password"/>
        <button className="btn justify-center py-3">Sign in</button>
      </form></>)}
  </div></div>);
}
