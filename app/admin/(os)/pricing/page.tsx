"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { db, dollars } from "@/lib/buyback";
import {
  type Option,
  match,
  categories,
  parsePrice,
  validPair,
  ceiling,
} from "@/lib/trade";
type Row = Option & {
  low_cents: number | null;
  high_cents: number | null;
  enabled: boolean;
  revision: number;
  updated_at: string;
};
const fmt = (n: number | null) => (n === null ? "" : String(n / 100));
function Editor({
  row,
  save,
  limit,
}: {
  row: Row;
  save: (r: Row) => void;
  limit: number | null;
}) {
  const [lo, low] = useState(fmt(row.low_cents)),
    [hi, high] = useState(fmt(row.high_cents)),
    [enabled, toggle] = useState(row.enabled),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  const dirty =
    lo !== fmt(row.low_cents) ||
    hi !== fmt(row.high_cents) ||
    enabled !== row.enabled;
  const a = parsePrice(lo),
    b = parsePrice(hi),
    valid = validPair(a, b);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !dirty) return;
    wait(true);
    try {
      const r = await db()
        ?.from("trade_catalog")
        .update({ low_cents: a, high_cents: b, enabled })
        .eq("id", row.id)
        .eq("revision", row.revision)
        .select()
        .single();
      if (!r?.data) throw Error();
      save(r.data);
      say("Saved");
    } catch {
      say("Save failed or another edit exists. Refresh before retrying.");
    } finally {
      wait(false);
    }
  }
  return (
    <form className="card p-4 grid gap-3" onSubmit={submit}>
      <div className="flex justify-between gap-2">
        <div>
          <p className="text-xs muted">{row.category}</p>
          <h2 className="font-bold break-words">{row.model}</h2>
        </div>
        <label className="shrink-0 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            disabled={busy}
            onChange={() => toggle(!enabled)}
          />{" "}
          Active
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(["Min", "Max"] as const).map((x, i) => (
          <label key={x} className="text-sm">
            {x} ($)
            <input
              className="input"
              disabled={busy}
              inputMode="decimal"
              placeholder="Blank"
              aria-label={row.model + " " + x}
              value={i ? hi : lo}
              onChange={(e) => (i ? high : low)(e.target.value)}
            />
          </label>
        ))}
      </div>
      {!valid ? (
        <p role="alert">Clear both or enter positive prices with max ≥ min.</p>
      ) : b !== null && limit !== null && b > limit ? (
        <p className="text-amber-700">
          Above your target by {dollars(b - limit)}
        </p>
      ) : null}
      <div className="flex gap-2 items-center flex-wrap text-sm">
        <button
          className="btn disabled:opacity-50"
          disabled={!valid || !dirty || busy}
        >
          {busy ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          className="underline"
          disabled={busy}
          onClick={() => {
            low("");
            high("");
          }}
        >
          Clear range
        </button>
        <span role="status">
          {busy
            ? ""
            : msg && msg !== "Saved"
              ? msg
              : dirty
                ? "Unsaved"
                : msg ||
                  (!enabled
                    ? "Hidden"
                    : a === null
                      ? "Manual review"
                      : "Range ready")}
        </span>
      </div>
      <p className="muted text-xs">
        Updated {new Date(row.updated_at).toLocaleString()}
      </p>
    </form>
  );
}
export default function Pricing() {
  const [rows, set] = useState<Row[]>([]),
    [msg, say] = useState("Loading catalog…"),
    [q, search] = useState(""),
    [cat, filter] = useState(""),
    [mode, view] = useState(""),
    [count, more] = useState(12),
    [costs, calculate] = useState(["", "", "", ""]);
  useEffect(() => {
    async function load() {
      try {
        const result = await db()
          ?.from("trade_catalog")
          .select("*")
          .order("model");
        if (!result?.data?.length) throw Error();
        set(result.data);
        say("");
      } catch {
        say(
          "Catalog unavailable. Check admin access and database configuration.",
        );
      }
    }
    load();
  }, []);
  const vals = costs.map(parsePrice);
  const limit =
    vals[0] && vals[3] && !vals.some(Number.isNaN)
      ? ceiling(vals[0], vals[1] || 0, vals[2] || 0, vals[3])
      : null;
  const visible = rows.filter(
    (x) =>
      (!cat || x.category === cat) &&
      match(x.model, q) &&
      (!mode ||
        (mode === "hidden"
          ? !x.enabled
          : x.enabled && (mode === "blank") === (x.low_cents === null))),
  );
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form),
      category = String(f.get("category")),
      model = String(f.get("model")).trim();
    const kind = rows.find((x) => x.category === category)?.kind;
    if (!kind || model.length < 2)
      return say("Select a category and enter the model.");
    const r = await db()
      ?.from("trade_catalog")
      .insert({
        category,
        kind,
        model,
        sizes: String(f.get("sizes"))
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      })
      .select()
      .single();
    if (!r?.data)
      return say("Could not add. Check for a duplicate or invalid model.");
    set([r.data, ...rows]);
    search(model);
    filter("");
    view("");
    form.reset();
    say("Model added for manual review.");
  }
  return (
    <div className="grid gap-4 min-w-0 pb-32">
      <div>
        <p className="eyebrow">Buyback</p>
        <h1 className="text-3xl font-bold">Trade-in pricing</h1>
        <p className="muted mt-2">
          Cash you pay sellers. Both fields blank means manual review. Prices
          never change inventory. Save each row before filtering.
        </p>
        <Link className="underline" href="/admin/buyback">
          Review leads
        </Link>{" "}
        ·{" "}
        <Link href="/sell" target="_blank" className="underline">
          Seller preview ↗
        </Link>
      </div>
      <details className="card p-4">
        <summary className="font-bold cursor-pointer">
          What can I afford to pay?
        </summary>
        <div className="grid grid-cols-2 gap-3 mt-3">
          {[
            "Quick resale",
            "Round trip",
            "Repairs + fees",
            "Target profit",
          ].map((x, i) => (
            <label key={x}>
              {x} ($)
              <input
                className="input"
                inputMode="decimal"
                value={costs[i]}
                onChange={(e) =>
                  calculate(costs.map((v, j) => (i === j ? e.target.value : v)))
                }
              />
            </label>
          ))}
        </div>
        <p className="font-semibold mt-3">
          {limit === null
            ? "Enter resale and target profit. Blank costs count as zero."
            : limit <= 0
              ? "Pass at these costs."
              : "Maximum to pay: " + dollars(limit)}
        </p>
        <p className="text-sm muted">
          Private estimate for comparison only. No automatic offers.
        </p>
      </details>
      <details className="card p-4">
        <summary className="font-bold cursor-pointer">Add model</summary>
        <form className="grid gap-3 mt-3" onSubmit={add}>
          <select className="input" aria-label="New category" name="category">
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input
            className="input"
            aria-label="Model"
            name="model"
            placeholder="Model"
            maxLength={95}
            required
          />
          <input
            className="input"
            name="sizes"
            aria-label="Storage options"
            placeholder="Optional storage, comma separated"
          />
          <button className="btn">Add for manual review</button>
        </form>
      </details>
      <div className="grid gap-2 md:grid-cols-3">
        <input
          type="search"
          className="input"
          placeholder="Search models"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          className="input"
          aria-label="Category"
          value={cat}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          className="input"
          aria-label="Status"
          value={mode}
          onChange={(e) => view(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="blank">Manual review</option>
          <option value="priced">Range ready</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>
      <p role="status">{msg || visible.length + " models"}</p>
      <div className="grid gap-3 xl:grid-cols-2">
        {visible.slice(0, count).map((row) => (
          <Editor
            key={row.id}
            row={row}
            limit={limit}
            save={(r) => set((old) => old.map((x) => (x.id === r.id ? r : x)))}
          />
        ))}
      </div>
      {visible.length > count && (
        <button className="btn-ghost" onClick={() => more(count + 24)}>
          Show more
        </button>
      )}
    </div>
  );
}
