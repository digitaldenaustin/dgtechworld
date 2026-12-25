export const conditions = ["Fair", "Good", "Excellent", "Premium"];
export const capacities = ["64GB", "128GB", "256GB", "512GB", "1TB", "2TB"];
export const keys = [...conditions, ...capacities];
export type Prices = Record<string, number>;
export type Model = {
  id: string;
  name: string;
  base: number;
  caps: string[];
  active: boolean;
  over: Prices;
  min: number | null;
  max: number | null;
};
export type Book = { rules: Prices; rows: Model[] };
export type Edition = {
  book: Book;
  specs: Record<string, string[]>;
  revision: number;
  updated_at: string;
};
export type Range = {
  model: string;
  minimum_cents: number;
  maximum_cents: number;
};
export const usd = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(v / 100);
export const cents = (s: string) => {
  if (!/^\d+(\.\d{1,2})?$/.test(s.trim())) return NaN;
  return Math.round(Number(s) * 100);
};
export const supported = (r: Model, k: string) =>
  conditions.includes(k) || r.caps.includes(k);
export const fee = (r: Model, k: string, rules: Prices) =>
  r.over[k] ?? rules[k];
export function finalPrice(
  r: Model,
  rules: Prices,
  grade: string,
  size: string,
) {
  if (!conditions.includes(grade) || !r.caps.includes(size)) return null;
  return r.base + fee(r, grade, rules) + fee(r, size, rules);
}
export function bounds(r: Model, rules: Prices): Range {
  return {
    model: r.name,
    minimum_cents: r.min ?? finalPrice(r, rules, "Fair", r.caps[0]) ?? 0,
    maximum_cents:
      r.max ?? finalPrice(r, rules, "Premium", r.caps.at(-1)!) ?? 0,
  };
}
export const visibleRanges = (book: Book) =>
  book.rows
    .filter((r) => r.active && r.caps.length)
    .reverse()
    .map((r) => bounds(r, book.rules));
export function generation(name: string) {
  return name.match(/^iPhone (\d+|SE|Air|Duo)/i)?.[1] || "Other";
}
const valid = (v: number) => Number.isInteger(v) && v >= 0 && v < 100000000;
export function validate(b: Book, specs: Edition["specs"]) {
  const seen = new Set<string>();
  if (!keys.every((k) => valid(b.rules[k]))) return "Check global surcharges.";
  for (const r of b.rows) {
    const name = r.name.trim().toLowerCase();
    if (
      !/^iPhone [A-Za-z0-9() .+-]{1,64}$/.test(r.name) ||
      r.name !== r.name.trim() ||
      seen.has(name)
    )
      return "Check the model name or duplicate entry for " + r.name;
    seen.add(name);
    if (
      r.caps.join() !== (specs[r.name] ?? []).join() ||
      (!r.caps.length && r.active)
    )
      return "Check capacities for " + r.name;
    if (
      !valid(r.base) ||
      [r.min, r.max].some((v) => v != null && !valid(v)) ||
      Object.entries(r.over).some(([k, v]) => !supported(r, k) || !valid(v))
    )
      return "Use nonnegative amounts with up to two decimals for " + r.name;
    const p = bounds(r, b.rules);
    if (r.caps.length && p.minimum_cents > p.maximum_cents)
      return "Minimum exceeds maximum for " + r.name;
  }
  return "";
}
export const newRow = (
  name: string,
  base: number,
  specs: Edition["specs"],
): Model => ({
  id: crypto.randomUUID(),
  name,
  base,
  active: false,
  caps: specs[name] ?? [],
  over: {},
  min: null,
  max: null,
});
// Strict template: commas, newlines and quotes cannot occur in valid names or prices.
const header = [
  "ID",
  "Model",
  "Base USD",
  "Active",
  "Min override",
  "Max override",
  ...keys.map((k) => k + " surcharge"),
  "Min USD",
  "Max USD",
];
const money = (v: number | null) => (v == null ? "" : (v / 100).toFixed(2));
export function toCSV(b: Book) {
  return [
    header,
    [
      "GLOBAL",
      "",
      "",
      "",
      "",
      "",
      ...keys.map((k) => money(b.rules[k])),
      "",
      "",
    ],
    ...b.rows.map((r) => {
      const p = bounds(r, b.rules);
      return [
        r.id,
        r.name,
        money(r.base),
        r.active ? "yes" : "no",
        money(r.min),
        money(r.max),
        ...keys.map((k) => (supported(r, k) ? money(r.over[k]) : "N/A")),
        r.caps.length ? money(p.minimum_cents) : "",
        r.caps.length ? money(p.maximum_cents) : "",
      ];
    }),
  ]
    .map((x) => x.join(","))
    .join("\r\n");
}
export function fromCSV(text: string, b: Book, specs: Edition["specs"]): Book {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (lines.shift() !== header.join(","))
    throw Error("Use the exported template with the same headers.");
  const out = structuredClone(b),
    ids = new Set<string>();
  for (const line of lines) {
    if (!line.trim()) continue;
    const fields = line.split(",").map((s) => s.trim());
    if (fields.length !== header.length) throw Error("Incorrect column count.");
    const [id, name, base, active, min, max] = fields;
    if (id && ids.has(id)) throw Error("Duplicate ID.");
    ids.add(id);
    if (id === "GLOBAL") {
      keys.forEach((k, i) => (out.rules[k] = cents(fields[6 + i])));
      continue;
    }
    const r = id ? out.rows.find((x) => x.id === id) : newRow(name, 0, specs);
    if (!r || !["yes", "no"].includes(active))
      throw Error("Unknown ID or invalid status. Use yes or no.");
    if (!id) out.rows.push(r);
    Object.assign(r, {
      name,
      base: cents(base),
      active: active === "yes",
      caps: specs[name] ?? [],
      min: min ? cents(min) : null,
      max: max ? cents(max) : null,
      over: {},
    });
    keys.forEach((k, i) => {
      const value = fields[6 + i];
      if (value && value !== "N/A") r.over[k] = cents(value);
    });
  }
  const error = validate(out, specs);
  if (error) throw Error(error);
  return out;
}
