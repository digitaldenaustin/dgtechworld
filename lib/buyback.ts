import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./supabase/client";
export const db = () => createClient() as unknown as SupabaseClient | null;
export const kinds = [
  "Phone",
  "Tablet",
  "Laptop",
  "Gaming console",
  "Camera",
  "Watch / wearable",
  "VR headset",
  "Drone",
  "Audio",
  "Other",
];
export type Model = {
  id: string;
  kind: string;
  model: string;
  variant: string;
};
export type Rule = Model & {
  active: boolean;
  reviewed: string;
  resale: number;
  goal: number;
  risk: number;
  offer: number;
  fair: number;
  battery: number;
  missing: number;
};
export const dollars = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(n / 100);
export async function buying() {
  const r = await db()?.rpc("buying_now");
  return (r?.data ?? []) as Model[];
}
