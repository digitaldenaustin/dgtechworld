"use client";
import { useEffect, useState } from "react";
import { db } from "./buyback";
export type Price = { id: string; category: string; model: string; low: number; high: number };
/** Approved buying ranges, straight from admin pricing. Never hard-coded. */
export function usePrices() {
  const [prices, setPrices] = useState<Price[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "offline">("loading");
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let r = await db()?.rpc("trade_prices");
        if (r?.error) r = await db()?.rpc("trade_prices"); // one retry
        if (!live) return;
        if (!r || r.error) throw r?.error ?? Error("offline");
        setPrices(r.data as Price[]);
        setStatus("ready");
      } catch {
        if (live) setStatus("offline");
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  return { prices, status };
}
/** Newest generation first, then Pro Max, Pro, Plus, base, mini. */
export const generation = (model: string) => Number(/\d+/.exec(model)?.[0] ?? 0);
const tier = (m: string) =>
  /pro max/i.test(m) ? 0 : /pro/i.test(m) ? 1 : /plus/i.test(m) ? 2 : /mini/i.test(m) ? 4 : 3;
export const newestFirst = (a: { model: string }, b: { model: string }) =>
  generation(b.model) - generation(a.model) || tier(a.model) - tier(b.model) || a.model.localeCompare(b.model);
