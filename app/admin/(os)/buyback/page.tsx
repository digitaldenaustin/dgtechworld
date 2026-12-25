"use client";
import { useState, useEffect } from "react";
import { db, kinds, dollars, type Rule } from "@/lib/buyback";
import { useAdminData, syncInquiryStatus } from "@/lib/store";
import { ledger, austinDate } from "@/lib/operations";
import { CATEGORIES } from "@/lib/types";
import Link from "next/link";
const labels = {
  resale: "Quick resale",
  goal: "Target profit",
  risk: "Costs + risk",
  offer: "Starting offer",
  fair: "Fair deduction",
  battery: "Battery below 85%",
  missing: "Missing accessories",
};
const fields = Object.keys(labels) as (keyof typeof labels)[];
type Lead = {
  id: string;
  model: string;
  storage: string;
  device_type: string;
  customer_name: string;
  asking_price_cents: number | null;
  estimate_low: number | null;
  estimate_high: number | null;
  referral_tag: string | null;
  status: string;
  buyback_id: string | null;
  condition: string;
  details: string;
  defects: string;
};
type Offer = { lead: string; amount: number; note: string; created_at: string };
const cash = (f: FormData, k: string) => Math.round(Number(f.get(k)) * 100);
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/(\d)\s+(gb|tb)/g, "$1$2")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
function matches(title: string, query: string) {
  const set = new Set(words(title)),
    terms = words(query);
  return terms.length > 0 && terms.every((t) => set.has(t));
}
export default function Buyback() {
  const { data, ready, error } = useAdminData();
  const [book, setBook] = useState<Rule[]>([]),
    [leads, setLeads] = useState<Lead[]>([]),
    [offers, setOffers] = useState<Offer[]>([]);
  const [edit, select] = useState<Rule>(),
    [notice, say] = useState(""),
    [loaded, load] = useState(false),
    [busy, setBusy] = useState(false),
    [code, setCode] = useState(""),
    [ceiling, setCeiling] = useState<number>();
  async function refresh() {
    const c = db();
    if (!c) throw Error("Connect the development database for pricing.");
    const [a, b, d] = await Promise.all([
      c.from("buyback_rules").select("*").order("model"),
      c
        .from("sell_submissions")
        .select(
          "id,model,storage,device_type,customer_name,asking_price_cents,estimate_low,estimate_high,referral_tag,status,buyback_id,condition,details,defects",
        )
        .order("created_at", { ascending: false }),
      c
        .from("buyback_offers")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);
    if (a.error || b.error || d.error)
      throw Error(
        "Could not read buyback records. Check access and migration.",
      );
    setBook(a.data);
    setLeads(b.data);
    setOffers(d.data);
    load(true);
  }
  useEffect(() => {
    refresh().catch((e) => say(e.message));
  }, []);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    say("");
    try {
      await fn();
      await refresh();
      say("Saved. No external message sent.");
    } catch (e) {
      say(
        e instanceof Error
          ? e.message
          : "Save unconfirmed. Reload before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!ready || !loaded || error)
    return <p role="status">{notice || error || "Loading pricing…"}</p>;
  const c = db()!;
  const books = ledger(data),
    month = books.period(austinDate().slice(0, 7));
  const held = data.products.filter(
    (p) => !p.isTestData && !["sold", "archived"].includes(p.status),
  );
  const tied = held.reduce(
    (s, p) => s + (p.costVerified ? (p.purchaseCost ?? 0) * (p.stock ?? 1) : 0),
    0,
  );
  const won = leads.filter((l) => l.status === "completed").length;
  const ref = "https://dgtechworld.com/sell?utm_source=referral&ref=" + code;
  return (
    <div className="grid gap-4 min-w-0">
      <div>
        <p className="muted text-sm">Private • Austin</p>
        <h1 className="font-bold text-3xl">Buying desk</h1>
      </div>
      <div className="grid gap-2 grid-cols-2 md:grid-cols-4">
        {[
          ["Seller leads", leads.length],
          ["Completed", won + " / " + leads.length],
          ["Verified stock cost", dollars(tied * 100)],
          [
            month.excluded ? "Partial monthly net" : "Monthly net",
            dollars(month.net * 100),
          ],
        ].map(([k, v]) => (
          <div className="card p-4" key={k}>
            <p className="text-xs muted">{k}</p>
            <strong className="text-xl">{v}</strong>
          </div>
        ))}
      </div>
      <p className="text-sm">
        Monthly goal $4,000 · {dollars(Math.max(0, 400000 - month.net * 100))}{" "}
        remaining ·{" "}
        {held.filter((p) => !p.costVerified || p.purchaseCost == null).length}{" "}
        stock costs unverified
      </p>
      <p role="status" className="sticky top-2 z-10 bg-[var(--surface)]">
        {notice}
      </p>
      <fieldset disabled={busy} className="min-w-0 grid gap-4">
        <section className="card p-4 grid gap-3">
          <h2 className="font-bold text-xl">Price book</h2>
          <p className="text-sm muted">
            Review every 14 days. Only enabled, current models appear on the
            website. The starting offer must leave room below your private
            limit. Ranges round down to $5 after deductions.
          </p>
          {book.map((r) => (
            <button
              key={r.id}
              className="text-left border-b py-2"
              onClick={() => {
                select(r);
                setCeiling(undefined);
              }}
            >
              {r.model} {r.variant} ·{" "}
              {r.active
                ? Date.now() - Date.parse(r.reviewed) > 14 * 86400000
                  ? "Expired"
                  : "Enabled"
                : "Paused"}{" "}
              · {dollars(r.offer)} · Edit
            </button>
          ))}
          <form
            className="grid gap-3"
            key={edit?.id || "add"}
            onChange={(e) => {
              const f = new FormData(e.currentTarget);
              setCeiling(cash(f, "resale") - cash(f, "goal") - cash(f, "risk"));
            }}
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form);
              const values = Object.fromEntries(
                fields.map((k) => [k, cash(f, k)]),
              );
              if (
                values.offer < 1000 ||
                values.offer >= values.resale - values.goal - values.risk
              ) {
                say(
                  "Starting offer must be at least $10 and below your private limit.",
                );
                return;
              }
              const row = {
                kind: f.get("kind"),
                model: String(f.get("model")).trim(),
                variant: String(f.get("variant")).trim(),
                ...values,
                active: f.has("active"),
                reviewed: new Date().toISOString(),
              };
              run(async () => {
                const q = c.from("buyback_rules");
                const result = await (
                  edit ? q.update(row).eq("id", edit.id) : q.insert(row)
                )
                  .select("id")
                  .single();
                if (result.error)
                  throw Error(
                    "Pricing not saved. Check for duplicate variants and invalid values.",
                  );
                select(undefined);
                form.reset();
                setCeiling(undefined);
              });
            }}
          >
            <div className="grid gap-2 sm:grid-cols-3">
              <label>
                Type
                <select
                  className="input w-full"
                  name="kind"
                  defaultValue={edit?.kind}
                >
                  {kinds.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Model
                <input
                  className="input w-full"
                  required
                  name="model"
                  minLength={2}
                  maxLength={95}
                  defaultValue={edit?.model}
                />
              </label>
              <label>
                Storage / variant
                <input
                  className="input w-full"
                  name="variant"
                  maxLength={60}
                  defaultValue={edit?.variant}
                />
              </label>
            </div>
            <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
              {fields.map((k) => (
                <label className="text-sm min-w-0" key={k}>
                  {labels[k]} ($)
                  <input
                    type="number"
                    step=".01"
                    min="0"
                    max="100000"
                    required
                    name={k}
                    className="input w-full"
                    defaultValue={edit ? edit[k] / 100 : undefined}
                  />
                </label>
              ))}
              <div className="p-2 rounded-xl bg-[var(--brand-soft)]">
                Private limit
                <br />
                <b>
                  {dollars(
                    ceiling ?? (edit ? edit.resale - edit.goal - edit.risk : 0),
                  )}
                </b>
              </div>
            </div>
            <label>
              <input
                type="checkbox"
                name="active"
                defaultChecked={edit?.active}
              />{" "}
              I verified this price and want to enable estimates
            </label>
            <div className="flex gap-2">
              <button className="btn">
                {edit ? "Save review" : "Add rule"}
              </button>
              {edit && (
                <button
                  type="button"
                  onClick={() => {
                    select(undefined);
                    setCeiling(undefined);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
        <details className="card p-4">
          <summary className="cursor-pointer font-bold">
            Capital, turnover and sold prices
          </summary>
          <label>
            Inventory budget ($)
            <input
              className="input w-full"
              type="number"
              min="0"
              placeholder="Enter available capital plus stock cost"
              onInput={(e) => {
                const x = e.currentTarget;
                const o = x.parentElement?.querySelector("output");
                if (o)
                  o.textContent = x.value
                    ? dollars((Number(x.value) - tied) * 100) +
                      " after verified stock cost"
                    : "";
              }}
            />
            <output />
          </label>
          <p>
            Actual cash may differ. Excludes unverified costs and outstanding
            expenses.
          </p>
          {books.sales.slice(0, 20).map((s) => {
            const p = data.products.find((p) => p.id === s.productId);
            const days = p?.purchaseDate
              ? Math.round(
                  (Date.parse(s.saleDate.slice(0, 10)) -
                    Date.parse(p.purchaseDate)) /
                    86400000,
                )
              : null;
            return (
              <p key={s.id}>
                {s.productTitle} · {dollars(s.salePrice * 100)} ·{" "}
                {days != null && days >= 0 ? days + " days" : "Timing unknown"}
              </p>
            );
          })}
          {!books.sales.length && (
            <p>No recorded sales to use as comparables yet.</p>
          )}
        </details>
        <details className="card p-4">
          <summary className="cursor-pointer font-bold">Referral links</summary>
          <input
            aria-label="Referral code"
            className="input w-full"
            placeholder="Partner code"
            value={code}
            onChange={(e) =>
              setCode(
                e.target.value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32),
              )
            }
          />
          {code && (
            <>
              <p className="break-all">{ref}</p>
              <button
                className="btn"
                onClick={() =>
                  navigator.clipboard
                    .writeText(ref)
                    .then(() =>
                      say("Copied production link. Use after launch."),
                    )
                    .catch(() => say("Copy the link manually."))
                }
              >
                Copy launch link
              </button>
            </>
          )}
          {[...new Set(leads.map((l) => l.referral_tag).filter(Boolean))].map(
            (k) => {
              const rows = leads.filter((l) => l.referral_tag === k);
              return (
                <p key={k}>
                  {k} · {rows.length} leads ·{" "}
                  {rows.filter((l) => l.status === "completed").length}{" "}
                  completed
                </p>
              );
            },
          )}
        </details>
        <h2 className="font-bold text-xl">Seller inquiries</h2>
        {!leads.length && <p>No seller inquiries yet.</p>}
        {leads.map((l) => {
          const r = book.find((x) => x.id === l.buyback_id);
          const title = [l.model, l.storage].filter(Boolean).join(" ");
          const buyers = data.requests.filter(
            (x) =>
              x.status === "open" &&
              x.consent &&
              x.notifyRestock &&
              matches(title, x.wanted) &&
              (!x.maxPrice || !r || x.maxPrice * 100 >= r.resale),
          );
          return (
            <details key={l.id} className="card p-4">
              <summary className="font-bold cursor-pointer">
                {title} · {l.status} · {buyers.length} possible matches
              </summary>
              <p>
                {l.customer_name} · {l.condition} ·{" "}
                {l.asking_price_cents != null
                  ? "Asks " + dollars(l.asking_price_cents)
                  : "No ask"}{" "}
                ·{" "}
                {l.estimate_high
                  ? dollars(l.estimate_low!) + "–" + dollars(l.estimate_high)
                  : "Manual review"}
              </p>
              <p className="break-words">
                {l.defects} {l.details}
              </p>
              {r && (
                <p>
                  Current base ceiling before deductions{" "}
                  {dollars(r.resale - r.goal - r.risk)}
                </p>
              )}
              {buyers.map((x) => (
                <p key={x.id}>
                  {x.wanted} ·{" "}
                  {x.maxPrice ? dollars(x.maxPrice * 100) : "Budget unknown"} ·
                  verify specs
                </p>
              ))}
              <Link className="underline" href="/admin/marketing">
                Open inbox for photos and contact
              </Link>
              <select
                className="input w-full my-2"
                aria-label="Update lead"
                disabled={busy || l.status === "completed"}
                value={l.status}
                onChange={(e) => {
                  const status = e.target.value;
                  run(async () => {
                    const out = await syncInquiryStatus("sell", l.id, status);
                    if (out.error) throw Error(out.error);
                  });
                }}
              >
                {[
                  ...new Set([
                    l.status,
                    "new",
                    "reviewing",
                    "offered",
                    "accepted",
                    "pickup_scheduled",
                    "declined",
                    "cancelled",
                  ]),
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {offers
                .filter((o) => o.lead === l.id)
                .map((o) => (
                  <p key={o.created_at}>
                    {o.created_at.slice(0, 10)} · {dollars(o.amount)} · {o.note}
                  </p>
                ))}
              <form
                className="grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const el = e.currentTarget,
                    f = new FormData(el);
                  run(async () => {
                    const res = await c
                      .from("buyback_offers")
                      .insert({
                        lead: l.id,
                        amount: cash(f, "amount"),
                        note: f.get("note"),
                      });
                    if (res.error) throw Error("Could not save offer.");
                    el.reset();
                  });
                }}
              >
                <input
                  className="input"
                  required
                  type="number"
                  name="amount"
                  step=".01"
                  min="0.01"
                  max="100000"
                  placeholder="Offer $"
                />
                <input
                  name="note"
                  className="input"
                  placeholder="Private negotiation notes"
                  maxLength={300}
                />
                <button className="btn">Log offer only</button>
              </form>
              {["accepted", "pickup_scheduled"].includes(l.status) && (
                <form
                  className="grid gap-2 mt-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    run(async () => {
                      const res = await c.rpc("receive_device", {
                        submission: l.id,
                        device_title: title,
                        department: f.get("category"),
                        paid: cash(f, "paid"),
                        listed: cash(f, "listed"),
                      });
                      if (res.error)
                        throw Error("Check purchase status before retrying.");
                      location.assign("/admin/inventory");
                    });
                  }}
                >
                  <select name="category" className="input">
                    {CATEGORIES.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <input
                    name="paid"
                    required
                    className="input"
                    type="number"
                    step=".01"
                    min=".01"
                    placeholder="Actual paid $"
                  />
                  <input
                    name="listed"
                    required
                    className="input"
                    type="number"
                    step=".01"
                    min=".01"
                    placeholder="List $"
                    defaultValue={r ? r.resale / 100 : undefined}
                  />
                  <label>
                    <input type="checkbox" required /> I received and paid for
                    this device.
                  </label>
                  <button className="btn">
                    Record purchase and private inventory
                  </button>
                </form>
              )}
            </details>
          );
        })}
      </fieldset>
    </div>
  );
}
