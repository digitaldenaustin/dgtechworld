import { createBrowserClient } from "@supabase/ssr";
export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL &&
                 process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
export function createClient() {
  if (!supabaseConfigured()) return null;
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
