"use client";
import { useState, useEffect, Fragment } from "react";
import Link from "next/link";
import { Pencil, Download, Upload, Plus, Save, Check } from "lucide-react";
import { PhoneRanges } from "@/components/PhoneRanges";
import { edition } from "@/lib/pricingClient";
import {
  keys,
  usd,
  cents,
  bounds,
  fee,
  visibleRanges,
  validate,
  supported,
  generation,
  newRow,
  fromCSV,
  toCSV,
  type Model,
  type Book,
  type Edition,
} from "@/lib/selling";

function Amount({
  value,
  label,
  change,
  placeholder,
}: {
  value: number | null;
  label: string;
  change: (n: number | null) => void;
  placeholder?: string;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      className="input min-w-0 tabular-nums"
      aria-label={label}
      type="number"
      step="0.01"
      min="0"
      inputMode="decimal"
      placeholder={placeholder}
      value={
        typed ?? (value == null || !Number.isFinite(value) ? "" : value / 100)
      }
      onBlur={() => setTyped(null)}
      onChange={(e) => {
        setTyped(e.target.value);
        change(e.target.value === "" ? null : cents(e.target.value));
      }}
    />
  );
}
const price = (n: number) => (Number.isFinite(n) ? usd(n) : "—");
const required = (v: number | null) => v ?? NaN;
export default function IPhones() {
  const [saved, setSaved] = useState<Edition>(),
    [b, setBook] = useState<Book>();
  const [q, search] = useState(""),
    [gen, filter] = useState(""),
    [edit, open] = useState(""),
    [pick, select] = useState<string[]>([]);
  const [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [preview, peek] = useState(false);
  const [adding, add] = useState(false),
    [bulk, mode] = useState("raise"),
    [delta, amount] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    edition()
      .then((x) => {
        if (live) {
          setSaved(x);
          setBook(x.book);
        }
      })
      .catch((e) => say(e.message));
    return () => {
      live = false;
    };
  }, []);
  const dirty = JSON.stringify(saved?.book) !== JSON.stringify(b);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  if (!saved || !b)
    return <p role="status">{msg || "Loading iPhone pricing…"}</p>;
  const error = validate(b, saved.specs);
  const filtered = b.rows.filter(
    (r) =>
      (!gen || generation(r.name) === gen) &&
      r.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const all = filtered.length > 0 && filtered.every((r) => pick.includes(r.id));
  const change = (next: Book) => {
    setBook(next);
    say("");
  };
  const patch = (id: string, part: Partial<Model>) =>
    change({
      ...b,
      rows: b.rows.map((r) => (r.id === id ? { ...r, ...part } : r)),
    });
  const rename = (r: Model, name: string) => {
    const caps = saved.specs[name] ?? [];
    patch(r.id, {
      name,
      caps,
      active: false,
      over: Object.fromEntries(
        Object.entries(r.over).filter(
          ([k]) => !keys.slice(4).includes(k) || caps.includes(k),
        ),
      ),
    });
  };
  const surcharge = (r: Model, k: string, v: number | null) => {
    const over = { ...r.over };
    if (v === null) delete over[k];
    else over[k] = v;
    patch(r.id, { over });
  };
  const save = async () => {
    if (busy || error || !dirty) return;
    lock(true);
    try {
      const result = await edition({ book: b, revision: saved.revision });
      setSaved(result);
      setBook(result.book);
      say("All changes saved");
      open("");
    } catch (e) {
      say((e as Error).message);
    } finally {
      lock(false);
    }
  };
  const bulkEdit = () => {
    if (!pick.length || delta == null || !Number.isFinite(delta)) return;
    const next = {
      ...b,
      rows: b.rows.map((r) =>
        pick.includes(r.id)
          ? {
              ...r,
              base:
                bulk === "set"
                  ? delta
                  : r.base + (bulk === "raise" ? delta : -delta),
            }
          : r,
      ),
    };
    const err = validate(next, saved.specs);
    if (err) return say(err);
    change(next);
    select([]);
    amount(null);
  };
  function exporting() {
    if (!b || error) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([toCSV(b)], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "iphone-pricing.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="min-w-0 space-y-4 pb-16">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <div className="eyebrow">Pricing Management</div>
          <h1 className="text-3xl font-bold tracking-tight mt-1">iPhones</h1>
          <p className="muted text-sm mt-1">
            {b.rows.filter((r) => r.active).length} active · {b.rows.length}{" "}
            models · Updated{" "}
            {new Date(saved.updated_at).toLocaleString("en-US", {
              timeZone: "America/Chicago",
            })}{" "}
            CT
          </p>
        </div>
        <button className="btn-soft" onClick={() => peek(!preview)}>
          {preview ? "Back to editor" : "Customer preview"}
        </button>
      </div>
      <div className="card p-3 flex items-center justify-between flex-wrap gap-2 sticky top-[calc(57px+env(safe-area-inset-top))] md:top-0 z-10 bg-[var(--surface)]">
        <div role="status" className="text-sm flex-1 min-w-32 break-words">
          <strong className={dirty ? "text-amber-600" : ""}>
            {dirty ? "Unsaved changes" : "Saved"}
          </strong>
          {(error || msg) && <p>{error || msg}</p>}
        </div>
        <button
          className="btn"
          disabled={!dirty || !!error || busy}
          onClick={save}
        >
          <Save size={16} />
          {busy ? "Saving…" : "Save all"}
        </button>
      </div>
      {preview ? (
        <div className="grid gap-4">
          <Link
            className="underline text-sm"
            href="/pricing/iphones"
            target="_blank"
          >
            Open saved guide ↗
          </Link>
          {error ? (
            <p>Correct pricing errors before previewing.</p>
          ) : (
            <PhoneRanges ranges={visibleRanges(b)} />
          )}
        </div>
      ) : (
        <fieldset disabled={busy} className="space-y-4 min-w-0 w-full">
          <details className="card p-4">
            <summary className="cursor-pointer font-semibold">
              Global surcharges · USD
            </summary>
            <p className="muted text-sm mt-2">
              Added to base. Individual overrides take priority.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-3">
              {keys.map((k) => (
                <label key={k} className="grid gap-1 text-sm">
                  {k}
                  <Amount
                    label={"Global " + k}
                    value={b.rules[k]}
                    change={(v) =>
                      change({ ...b, rules: { ...b.rules, [k]: required(v) } })
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          <div className="flex gap-2 flex-wrap">
            <button className="btn" onClick={() => add(!adding)}>
              <Plus size={16} />
              Add model
            </button>
            <button
              className="btn-ghost"
              disabled={!!error}
              onClick={exporting}
            >
              <Download size={16} />
              Export CSV
            </button>
            <label className="btn-ghost cursor-pointer">
              <Upload size={16} />
              Import CSV
              <input
                type="file"
                className="sr-only"
                accept=".csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  lock(true);
                  try {
                    if (file.size > 500000) throw Error("CSV exceeds 500 KB.");
                    change(fromCSV(await file.text(), b, saved.specs));
                    say("CSV staged. Review before saving.");
                    search("");
                    filter("");
                    select([]);
                    open("");
                  } catch (e) {
                    say((e as Error).message);
                  } finally {
                    lock(false);
                  }
                }}
              />
            </label>
          </div>
          <details className="text-sm muted">
            <summary className="cursor-pointer">
              How prices and CSV imports work
            </summary>
            <p className="mt-2">
              Condition and storage columns show base plus that one surcharge.
              Edit a price to override the surcharge. Combined price adds both
              to base. Minimum and maximum normally use Fair and Premium with
              the smallest and largest capacities. Manual limits replace only
              the displayed range.
            </p>
            <p className="mt-2">
              Export first. Keep IDs for updates, leave ID blank for new drafts.
              GLOBAL sets defaults. Blank model surcharges inherit them. Min USD
              and Max USD are calculated outputs. Missing rows are retained.
              Save all commits every pending edit.
            </p>
          </details>
          {adding && (
            <form
              className="card p-4 grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const name = String(f.get("model")).trim();
                const row = newRow(
                  name,
                  cents(String(f.get("base"))),
                  saved.specs,
                );
                const next = { ...b, rows: [row, ...b.rows] };
                const problem = validate(next, saved.specs);
                if (problem) return say(problem);
                change(next);
                open(row.id);
                filter("");
                search("");
                add(false);
              }}
            >
              <input
                required
                name="model"
                className="input"
                aria-label="New iPhone model"
                placeholder="iPhone model"
                maxLength={71}
              />
              <input
                required
                type="number"
                name="base"
                className="input"
                aria-label="New base price"
                placeholder="Base price in USD"
                min="0"
                step="0.01"
              />
              <p className="muted text-sm">
                Unverified names stay inactive until official storage options
                are added to the verified specifications.
              </p>
              <button className="btn">Add inactive draft</button>
            </form>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              className="input flex-1 min-w-40"
              type="search"
              placeholder="Search iPhones"
              aria-label="Search iPhones"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select
              className="input flex-1 min-w-36"
              aria-label="Generation"
              value={gen}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All generations</option>
              {[...new Set(b.rows.map((r) => generation(r.name)))].map((g) => (
                <option key={g} value={g}>
                  iPhone {g}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center flex-wrap gap-3 text-sm">
            <label className="flex gap-2 py-2">
              <input
                type="checkbox"
                checked={all}
                onChange={() =>
                  select(
                    all
                      ? pick.filter((id) => !filtered.some((x) => x.id === id))
                      : [...new Set([...pick, ...filtered.map((x) => x.id)])],
                  )
                }
              />
              Select visible ({filtered.length})
            </label>
            {!!pick.length && (
              <button onClick={() => select([])} className="underline">
                Clear selection ({pick.length})
              </button>
            )}
          </div>
          {!!pick.length && (
            <div className="card p-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <select
                aria-label="Bulk action"
                className="input"
                value={bulk}
                onChange={(e) => mode(e.target.value)}
              >
                <option value="raise">Raise base by</option>
                <option value="lower">Lower base by</option>
                <option value="set">Set base to</option>
              </select>
              <Amount
                value={delta}
                label="Bulk dollars"
                placeholder="USD"
                change={amount}
              />
              <button
                className="btn-soft col-span-2 sm:col-span-1"
                disabled={delta === null}
                onClick={bulkEdit}
              >
                Apply to {pick.length}
              </button>
            </div>
          )}
          <div className="min-w-0 overflow-x-auto sm:rounded-2xl sm:border sm:border-[var(--line)]">
            <table className="block sm:table w-full text-left text-sm tabular-nums">
              <thead className="hidden sm:table-header-group bg-[var(--surface-2)]">
                <tr>
                  {[
                    "Model",
                    "Base",
                    "Minimum",
                    "Maximum",
                    "Status",
                    "Actions",
                    ...keys,
                  ].map((k) => (
                    <th className="p-3 whitespace-nowrap" key={k}>
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="block sm:table-row-group">
                {filtered.map((r) => {
                  const editing = edit === r.id,
                    range = bounds(r, b.rules);
                  const td = "block sm:table-cell p-2 min-w-0 sm:min-w-28";
                  const lab = (k: string) => (
                    <span className="block text-xs muted sm:hidden mb-1">
                      {k}
                    </span>
                  );
                  return (
                    <Fragment key={r.id}>
                      <tr className="grid grid-cols-2 max-sm:rounded-2xl max-sm:border max-sm:bg-[var(--surface)] max-sm:p-2 max-sm:mb-3 sm:table-row border-b border-[var(--line)]">
                        <td className="col-span-2 p-2 sm:min-w-56 sm:sticky sm:left-0 bg-[var(--surface)]">
                          <div className="flex gap-2 items-center">
                            <input
                              type="checkbox"
                              aria-label={"Select " + r.name}
                              checked={pick.includes(r.id)}
                              onChange={() =>
                                select(
                                  pick.includes(r.id)
                                    ? pick.filter((i) => i !== r.id)
                                    : [...pick, r.id],
                                )
                              }
                            />
                            {editing ? (
                              <input
                                aria-label="Model name"
                                className="input"
                                value={r.name}
                                onChange={(e) => rename(r, e.target.value)}
                              />
                            ) : (
                              <strong className="break-words">{r.name}</strong>
                            )}
                          </div>
                          {!r.caps.length && (
                            <small>Unverified draft · activation locked</small>
                          )}
                        </td>
                        <td className={td}>
                          {lab("Base")}
                          {editing ? (
                            <Amount
                              label="Base"
                              value={r.base}
                              change={(v) => patch(r.id, { base: required(v) })}
                            />
                          ) : (
                            price(r.base)
                          )}
                        </td>
                        {(["min", "max"] as const).map((k, i) => {
                          const val = i
                            ? range.maximum_cents
                            : range.minimum_cents;
                          return (
                            <td className={td} key={k}>
                              {lab(i ? "Maximum" : "Minimum")}
                              {!r.caps.length ? (
                                "N/A"
                              ) : editing ? (
                                <Amount
                                  label={k + " override"}
                                  value={r[k]}
                                  placeholder={price(val)}
                                  change={(v) => patch(r.id, { [k]: v })}
                                />
                              ) : (
                                <span>
                                  {price(val)}
                                  {r[k] != null ? " *" : ""}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td className={td}>
                          <label className="flex gap-2 items-center py-2">
                            <input
                              disabled={!r.caps.length}
                              type="checkbox"
                              aria-label={"Active " + r.name}
                              checked={r.active}
                              onChange={() =>
                                patch(r.id, { active: !r.active })
                              }
                            />
                            {r.active ? "Active" : "Inactive"}
                          </label>
                        </td>
                        <td className={td + " col-span-2"}>
                          <button
                            className="btn-soft w-full"
                            onClick={() => open(editing ? "" : r.id)}
                          >
                            {editing ? (
                              <Check size={15} />
                            ) : (
                              <Pencil size={15} />
                            )}
                            {editing ? "Done" : "Edit"}
                          </button>
                        </td>
                        {keys.map((k) => (
                          <td
                            key={k}
                            className={td + (editing ? "" : " max-sm:hidden")}
                          >
                            {lab(k)}
                            {!supported(r, k) ? (
                              <span className="muted">N/A</span>
                            ) : editing ? (
                              <Amount
                                label={k + " price"}
                                value={r.base + fee(r, k, b.rules)}
                                change={(v) =>
                                  surcharge(
                                    r,
                                    k,
                                    v === null ? null : v - r.base,
                                  )
                                }
                              />
                            ) : (
                              <span>
                                {price(r.base + fee(r, k, b.rules))}
                                {r.over[k] != null ? " *" : ""}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      {editing && (
                        <tr className="block sm:table-row">
                          <td colSpan={16} className="block sm:table-cell pb-4">
                            <div className="sm:sticky sm:left-0 sm:max-w-[650px] p-3 bg-[var(--brand-soft)] rounded-xl space-y-3">
                              <strong>Model overrides · additional USD</strong>
                              <p className="text-xs">
                                Blank inherits global. Clear a minimum or
                                maximum to restore automatic calculation.
                                Renaming deactivates the model.
                              </p>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {keys
                                  .filter((k) => supported(r, k))
                                  .map((k) => (
                                    <label key={k}>
                                      {k}
                                      <Amount
                                        label={k + " override"}
                                        value={r.over[k] ?? null}
                                        placeholder={price(b.rules[k])}
                                        change={(v) => surcharge(r, k, v)}
                                      />
                                    </label>
                                  ))}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  className="btn-ghost"
                                  onClick={() =>
                                    patch(r.id, {
                                      min: null,
                                      max: null,
                                      over: {},
                                    })
                                  }
                                >
                                  Reset overrides
                                </button>
                                <button
                                  className="btn"
                                  onClick={save}
                                  disabled={!dirty || !!error}
                                >
                                  Save all changes
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            {!filtered.length && <p className="p-5">No matching iPhones.</p>}
          </div>
          <p className="muted text-xs">
            * Individual override. Storage verified against Apple Support.
            Prices in USD.
          </p>
        </fieldset>
      )}
    </div>
  );
}
