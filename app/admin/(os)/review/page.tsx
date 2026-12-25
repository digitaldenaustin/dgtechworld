"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminData, uid, captureDraft, syncDeal } from "@/lib/store";
import { extractDeal } from "@/lib/phase6";
import {
  checklistFor,
  dealToInventoryDraft,
  type SourcingDeal,
} from "@/lib/phase5";
import { matchRequests } from "@/lib/phase4";
import { austinDate, ledger } from "@/lib/operations";
import { tripEstimate } from "@/lib/trip";
import { CATEGORIES } from "@/lib/types";

const empty = {
  fixed: false,
  title: "",
  ask: "",
  resale: "",
  miles: "0",
  rate: "0.35",
  hours: "1",
  extra: "0",
  target: "150",
  category: "Other",
  origin: "Manual",
  key: "",
};
const usd = (v: number) =>
  v.toLocaleString("en-US", { style: "currency", currency: "USD" });
const fields = {
  ask: "Ask / actual paid ($)",
  resale: "Quick resale ($)",
  miles: "Round trip (mi)",
  rate: "Cost per mile ($)",
  extra: "Other costs ($)",
  hours: "Total hours",
  target: "Profit goal ($)",
};
const keys = Object.keys(fields) as (keyof typeof fields)[];
export default function Review() {
  const { data, ready, error, source, update } = useAdminData();
  const [f, set] = useState(empty),
    [raw, paste] = useState(""),
    [msg, say] = useState("");
  const [busy, lock] = useState(false),
    [confirmed, confirm] = useState(false);
  function change(p: Partial<typeof empty>) {
    set({ ...f, ...p });
    confirm(false);
    say("");
  }
  function intake(text: string, origin: string, key = "") {
    const x = extractDeal(text);
    set({
      ...empty,
      title: x.title,
      ask: String(x.askingPrice ?? ""),
      category: x.category || "Other",
      origin,
      key,
    });
    confirm(false);
    say("Verify model, price and all estimates before saving.");
  }
  useEffect(() => {
    const args = new URLSearchParams(location.hash.slice(1));
    const alert = args.get("alert");
    if (alert) {
      history.replaceState(null, "", location.pathname);
      paste(alert.slice(0, 500));
      intake(alert.slice(0, 500), "Imported alert");
      set((old) => {
        const next = { ...old };
        for (const k of ["resale", "target", "extra", "travel"] as const) {
          const v = args.get(k);
          if (v && /^\d{1,6}(\.\d{1,2})?$/.test(v)) {
            if (k === "travel") {
              next.miles = "1";
              next.rate = v;
              next.fixed = true;
            } else next[k] = v;
          }
        }
        return next;
      });
    }
  }, []);
  if (!ready || error)
    return (
      <p>{error ? "Data incomplete. Refresh before saving." : "Loading…"}</p>
    );
  const valid =
    f.title.trim() &&
    f.title !== "Untitled deal" &&
    keys.every((k) => /^\d{1,6}(\.\d{1,2})?$/.test(f[k])) &&
    +f.ask > 0;
  const result = valid
    ? tripEstimate(
        +f.resale,
        +f.ask,
        +f.miles,
        +f.rate,
        +f.extra,
        +f.hours,
        +f.target,
      )
    : null;
  const costs = result
    ? Math.round((result.travel + Number(f.extra)) * 100) / 100
    : 0;
  const deal: SourcingDeal = {
    id: "review",
    title: f.title.trim(),
    category: f.category,
    askingPrice: +f.ask,
    expectedResale: +f.resale,
    platform: f.origin,
    status: "watching",
    expenses: costs,
    targetProfit: +f.target,
    notes: JSON.stringify({ review: f }),
  };
  const product = {
    ...dealToInventoryDraft(deal, "review"),
    condition: "Untested",
    purchaseDate: austinDate(),
    transportCost: result?.travel,
    privateNotes:
      "Inspect and set condition before publishing. Other estimated costs " +
      usd(+f.extra) +
      " excluded from ledger. Record actual costs separately. " +
      f.key,
  };
  const matches = result
    ? matchRequests(
        data.requests.filter((r) => r.status === "open" && r.consent),
        [{ ...product, status: "available", isPublished: true }],
      ).filter((m) => m.matches.length).length
    : 0;
  const norm = (s: string) => s.trim().toLowerCase();
  const active = data.deals.filter(
    (d) => !["passed", "expired", "bought"].includes(d.status),
  );
  const selected = active.find((d) => d.id === f.key);
  const duplicate = data.products.some(
    (p) =>
      !["sold", "archived"].includes(p.status) &&
      norm(p.title) === norm(f.title),
  );
  const daily = ledger(data).period(austinDate());
  const summary =
    "DigitalDen · " +
    austinDate() +
    " · " +
    (daily.excluded ? "Partial " : "") +
    "net " +
    usd(daily.net) +
    " · " +
    active.length +
    " open deals · " +
    data.inquiries.filter((i) => i.status === "new").length +
    " new inquiries";
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s);
      say("Copied. Nothing sent.");
    } catch {
      say("Clipboard unavailable. Select the text manually.");
    }
  }
  async function save(buy: boolean) {
    if (!result || busy || (buy && !confirmed)) return;
    lock(true);
    try {
      if (!buy) {
        if (
          !selected &&
          active.some(
            (d) => norm(d.title) === norm(f.title) && d.askingPrice === +f.ask,
          )
        ) {
          say("Already watching this model at this price.");
          return;
        }
        const row = {
          ...selected,
          ...deal,
          id: selected?.id || uid(),
          status: selected?.status || deal.status,
          notes: JSON.stringify({ review: f, prior: previous(selected) }),
        };
        const r = await syncDeal(row);
        if (r.error) {
          say(r.error);
          return;
        }
        row.id = r.id || row.id;
        update({
          ...data,
          deals: [row, ...data.deals.filter((d) => d.id !== row.id)],
        });
        set({ ...f, key: row.id });
        say("Saved to watchlist.");
        return;
      }
      const id = uid(),
        draft = { ...product, id, slug: product.slug + "-" + id };
      const r = await captureDraft(draft, {
        id: uid(),
        productId: id,
        productTitle: draft.title,
        cost: +f.ask,
        date: austinDate(),
        source: f.origin,
      });
      if ("error" in r) {
        say(r.error || "Refresh and reconcile before retrying.");
        return;
      }
      const closed = selected
        ? { ...selected, status: "bought" as const }
        : null;
      const warn = closed ? (await syncDeal(closed)).error : null;
      update({
        ...data,
        products: [r.product, ...data.products],
        purchases: [r.purchase, ...data.purchases],
        deals: data.deals.map((d) =>
          closed && !warn && d.id === closed.id ? closed : d,
        ),
      });
      set(empty);
      paste("");
      say(
        "Purchase recorded. Draft is private. Add photos and testing in Inventory." +
          (warn ? " Close the watchlist entry manually." : ""),
      );
    } catch {
      say("Save not confirmed. Check Inventory and Sales before retrying.");
    } finally {
      lock(false);
      confirm(false);
    }
  }
  return (
    <div className="grid gap-4 min-w-0">
      <div>
        <p className="muted text-sm">DigitalDen / Sourcing · {source}</p>
        <h1 className="text-3xl font-bold">Deal review</h1>
      </div>
      <fieldset disabled={busy} className="grid gap-4 min-w-0">
        <section className="card grid gap-3 p-4">
          <select
            aria-label="Load deal"
            className="input"
            value=""
            onChange={(e) => {
              const id = e.target.value,
                d = active.find((d) => d.id === id),
                i = data.inquiries.find((i) => i.id === id);
              if (i) {
                const label = i.subject.replace(/^Sell: /, "");
                paste(label);
                intake(
                  label +
                    " " +
                    (i.message?.match(/^Asking \$[\d.]+/)?.[0] || ""),
                  "Website",
                  id,
                );
              }
              if (d) {
                let saved;
                try {
                  saved = JSON.parse(d.notes || "").review;
                } catch {}
                set({
                  ...empty,
                  ...saved,
                  title: d.title,
                  category: d.category || "Other",
                  origin: d.platform,
                  ask: String(d.askingPrice),
                  resale: String(d.expectedResale ?? ""),
                  extra: String(saved?.extra ?? d.expenses ?? 0),
                  key: id,
                });
                paste("");
                confirm(false);
                say("");
              }
            }}
          >
            <option value="">Choose a seller inquiry or watched deal</option>
            {data.inquiries
              .filter(
                (i) =>
                  i.kind === "sell" &&
                  [
                    "new",
                    "reviewing",
                    "contacted",
                    "offered",
                    "accepted",
                  ].includes(i.status),
              )
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.subject}
                </option>
              ))}
            {active.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} · {usd(d.askingPrice)}
              </option>
            ))}
          </select>
          <textarea
            className="input"
            aria-label="Alert"
            placeholder="Paste an alert or dictate a note, e.g. iPhone 16 Pro Max 256GB $400 Killeen"
            value={raw}
            onChange={(e) => paste(e.target.value)}
          />
          <button
            className="btn w-fit"
            disabled={!raw.trim()}
            onClick={() => intake(raw, "Manual")}
          >
            Read note
          </button>
          <label>
            Device
            <input
              className="input w-full"
              maxLength={120}
              value={f.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          <select
            className="input"
            aria-label="Category"
            value={f.category}
            onChange={(e) => change({ category: e.target.value })}
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {keys
              .filter((k) => !f.fixed || k !== "miles")
              .map((k) => (
                <label className="text-sm min-w-0" key={k}>
                  {k === "rate" && f.fixed ? "Travel total ($)" : fields[k]}
                  <input
                    inputMode="decimal"
                    className="input w-full"
                    value={f[k]}
                    onChange={(e) => change({ [k]: e.target.value })}
                  />
                </label>
              ))}
          </div>
          {f.fixed && (
            <button
              type="button"
              className="underline"
              onClick={() => change({ fixed: false, miles: "0", rate: "0.35" })}
            >
              Use mileage instead
            </button>
          )}
          <p className="text-sm muted">
            Use sold prices you verified. Adjust the sample mileage rate and
            time. Include fees, repairs and shipping in other costs.
          </p>
        </section>
        {result ? (
          <section className="card p-5 grid gap-3">
            <strong className="text-xl">
              {result.margin >= +f.target
                ? "Meets target"
                : result.ceiling < 0
                  ? "Costs leave no room for target"
                  : "Below target"}
            </strong>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                ["Est. profit", result.margin],
                ["Max buy", result.ceiling],
                ["Travel", result.travel],
                ["Per hour", result.hourly],
              ].map(([label, n]) => (
                <div key={label}>
                  <p className="muted text-sm">{label}</p>
                  <b className="text-lg">{usd(Number(n))}</b>
                </div>
              ))}
            </div>
            <p>
              {matches} potential buyer matches at this price. No one contacted.
            </p>
            <p className="text-sm">{checklistFor(f.category).join(" · ")}</p>
            <button className="btn" onClick={() => save(false)}>
              {selected ? "Update watchlist" : "Watch this deal"}
            </button>
            <details>
              <summary className="cursor-pointer font-bold">
                Record completed purchase
              </summary>
              {duplicate && (
                <p>Similar active inventory found. Check for duplicates.</p>
              )}
              <label className="block my-3">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => confirm(e.target.checked)}
                />{" "}
                I paid {usd(+f.ask)} and verified {usd(result.travel)} travel.
                Record once as a private draft. Other costs are estimates only.
              </label>
              <button
                className="btn"
                disabled={!confirmed}
                onClick={() => save(true)}
              >
                Save purchase and draft
              </button>
            </details>
            <details>
              <summary className="cursor-pointer">Marketing draft</summary>
              <p>
                {f.title} · {usd(+f.resale)} · Austin pickup · Inspect before
                paying · Cash only, firm, no holds.
              </p>
              <small>
                Verify condition, defects, availability and photos before
                sharing.
              </small>
            </details>
          </section>
        ) : (
          <p>
            Enter a device, positive prices and hours, and nonnegative costs to
            calculate.
          </p>
        )}
      </fieldset>
      <p role="status" className="font-medium">
        {msg}
      </p>
      <section className="card p-4 grid gap-3">
        <p>{summary}</p>
        <button className="btn-ghost" onClick={() => copy(summary)}>
          Copy daily report
        </button>
        <div className="flex gap-4 flex-wrap">
          {["inventory", "marketing", "today", "sourcing"].map((p) => (
            <Link className="underline capitalize" key={p} href={"/admin/" + p}>
              {p}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
function previous(d?: SourcingDeal) {
  try {
    const note = JSON.parse(d?.notes || "");
    return note.review ? note.prior : d?.notes;
  } catch {
    return d?.notes;
  }
}
