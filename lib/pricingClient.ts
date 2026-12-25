import { createClient } from "./supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Book, Edition } from "./selling";
export async function edition(change?: {
  book: Book;
  revision: number;
}): Promise<Edition> {
  const db = createClient() as unknown as SupabaseClient | null;
  if (!db) throw Error("Catalog connection unavailable.");
  const table = db.from("selling_catalogs");
  const query = change
    ? table
        .update({ book: change.book })
        .eq("revision", change.revision)
        .select()
    : table.select();
  const { data, error } = await query.eq("family", "iphone").single();
  if (error)
    throw Error(
      change
        ? "Save failed. Export your edits before reloading to check for another saved version."
        : "Could not load pricing. Check admin access and the catalog migration.",
    );
  return data;
}
