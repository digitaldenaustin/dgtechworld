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
  // Dev passcode mode: local development ONLY. Never in production, and
  // never as a fallback when Supabase is configured (allowlist decides).
  if (process.env.ADMIN_DEV_PASSCODE && process.env.NODE_ENV !== "production"
      && !supabaseConfigured()) {
    const jar = await cookies();
    if (jar.get("dda-dev-admin")?.value === "1")
      return { mode:"dev", email:"local dev admin" };
    return { mode:"login" };
  }
  return { mode:"setup" };
}

/** Server-side admin gate for server actions / route handlers. The admin
 *  layout already enforces this for pages; call this in any future server
 *  action that mutates data so enforcement never relies on the client.
 *  Returns the admin email, or null when not an allowlisted admin. */
export async function requireAdmin(): Promise<string|null> {
  const auth = await getAuthState();
  return auth.mode === "supabase" || auth.mode === "dev" ? auth.email : null;
}
