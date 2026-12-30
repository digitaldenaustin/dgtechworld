import type { SupabaseClient } from "@supabase/supabase-js";
import { currentChannel } from "./acquisition";
import { createClient } from "./supabase/client";
export type Activity = "visit" | "quote" | "text" | "call" | "email" | "social";
const KEY = "dd-visit";
let memory = "";
function session() {
  try {
    const old = sessionStorage.getItem(KEY);
    if (old) return old;
    const id = crypto.randomUUID();
    sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    return (memory ||= crypto.randomUUID());
  }
}
/** Records one storefront action. The database drops repeats and limits volume,
 *  then alerts the owner. Never pass a name, phone number or email address. */
export function logActivity(kind: Activity, summary = "") {
  try {
    const sb = createClient() as unknown as SupabaseClient | null;
    void sb
      ?.rpc("log_site_event", {
        p_kind: kind,
        p_summary: summary.slice(0, 600),
        p_source: currentChannel() ?? "direct",
        p_lang: document.documentElement.lang === "es" ? "es" : "en",
        p_session: session(),
      })
      .then(
        () => {},
        () => {},
      );
  } catch {
    /* Recording must never get in the customer's way. */
  }
}
