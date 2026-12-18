import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "../database.types";
export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL &&
                 process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
export async function createClient() {
  if (!supabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => { try { list.forEach(({name,value,options}) =>
          cookieStore.set(name,value,options)); } catch { /* read-only context */ } },
    }});
}
/** Service-role client: SERVER ONLY, bypasses RLS. Never import in client code.
 *  Returns null unless SUPABASE_SERVICE_ROLE_KEY is set (prefer leaving unset). */
export async function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const { createClient: create } = await import("@supabase/supabase-js");
  return create<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL, key,
    { auth: { persistSession: false } });
}
