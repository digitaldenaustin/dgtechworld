import "server-only";
import { cookies } from "next/headers";
import { createClient, supabaseConfigured } from "./supabase/server";
export type AuthState =
  | { mode:"supabase"; email:string }
  | { mode:"dev"; email:string }
  | { mode:"setup" } | { mode:"login" };
export async function getAuthState(): Promise<AuthState> {
  if (supabaseConfigured()) {
    const sb = await createClient();
    if (sb) {
      const { data } = await sb.auth.getUser();
      if (data.user?.email) {
        const { data: allow } = await sb.from("admin_allowlist")
          .select("email").ilike("email", data.user.email).maybeSingle();
        if (allow) return { mode:"supabase", email:data.user.email };
        return { mode:"login" }; // signed in but not allowlisted
      }
      return { mode:"login" };
    }
  }
  if (process.env.ADMIN_DEV_PASSCODE) {
    const jar = await cookies();
    if (jar.get("dda-dev-admin")?.value === "1")
      return { mode:"dev", email:"local dev admin" };
    return { mode:"login" };
  }
  return { mode:"setup" };
}
