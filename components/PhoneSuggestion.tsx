"use client";
import { useEffect, useState } from "react";
import { edition } from "@/lib/pricingClient";
import { finalPrice, usd, type Book } from "@/lib/selling";
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace("3rd generation", "3rd gen")
    .replace(/[^a-z0-9]/g, "");
export function PhoneSuggestion({
  model,
  size,
  grade,
  usePrice,
}: {
  model: string;
  size: string;
  grade: string;
  usePrice: (d: number) => void;
}) {
  const [book, set] = useState<Book>();
  useEffect(() => {
    let live = true;
    edition()
      .then((x) => {
        if (live) set(x.book);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const r = book?.rows.find((x) => x.active && norm(model) === norm(x.name));
  if (!book || !r) return null;
  const storage = r.caps.find((x) => norm(size) === norm(x));
  const amount = storage ? finalPrice(r, book.rules, grade, storage) : null;
  return (
    <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--brand-soft)] flex gap-3 items-center justify-between flex-wrap">
      {amount == null ? (
        <span>
          Choose a supported storage size and working condition for a
          suggestion.
        </span>
      ) : (
        <>
          <span>
            Suggested list price · <strong>{usd(amount)}</strong>
          </span>
          <button
            type="button"
            className="btn-soft"
            onClick={() => usePrice(amount / 100)}
          >
            Use suggestion
          </button>
        </>
      )}
    </div>
  );
}
