export type Option = {
  id: string;
  category: string;
  kind: string;
  model: string;
  sizes: string[];
};
export type Answers = {
  grade: string;
  size: string;
  working: string;
  owned: string;
  damage: string;
  back: string;
  unlocked: string;
};
export type Range = { low: number; high: number };
export type Request = {
  id: string | null;
  category: string;
  kind: string;
  model: string;
  answers: Answers;
  quote: Range | null;
  spec: string;
  referral: string;
};
export const categories = [
  "iPhones",
  "Samsung",
  "Pixel & premium phones",
  "MacBooks",
  "iPads & tablets",
  "Gaming & laptops",
  "Consoles",
  "Handhelds",
  "VR headsets",
  "Smart glasses",
  "Watches",
  "Cameras",
  "Action & pocket",
  "DJI drones",
  "Audio",
  "Power & PC gear",
];
export const spanish = [
  "iPhones",
  "Samsung",
  "Pixel y móviles premium",
  "MacBooks",
  "iPads y tabletas",
  "Portátiles y gaming",
  "Consolas",
  "Consolas portátiles",
  "Realidad virtual",
  "Gafas inteligentes",
  "Relojes",
  "Cámaras",
  "Acción y bolsillo",
  "Drones DJI",
  "Audio",
  "Energía y PC",
];
export const empty = (): Answers => ({
  grade: "",
  size: "",
  working: "",
  owned: "",
  damage: "",
  back: "",
  unlocked: "",
});
export const phone = (c: string) => categories.slice(0, 3).includes(c);
export const mayQuote = (item: Option | undefined, a: Answers) =>
  !!item &&
  a.working === "yes" &&
  a.owned === "yes" &&
  a.damage === "no" &&
  ["Fair", "Good", "Excellent", "Premium"].includes(a.grade) &&
  (item.kind !== "Phone" || (a.back === "no" && a.unlocked === "yes")) &&
  (!item.sizes.length || item.sizes.includes(a.size));
export const norm = (s: string) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export const match = (s: string, q: string) =>
  q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((k) => norm(s).includes(norm(k)));
export const parsePrice = (s: string) =>
  s.trim() === ""
    ? null
    : /^\d{1,6}(\.\d{1,2})?$/.test(s.trim())
      ? Math.round(Number(s) * 100)
      : NaN;
export const validPair = (a: number | null, b: number | null) =>
  (a === null && b === null) || (a != null && b != null && a > 0 && b >= a);
export function describe(t: Request) {
  const a = t.answers;
  const flags = [
    a.back === "yes"
      ? "Broken back glass"
      : a.back === "unsure"
        ? "Back glass unknown"
        : "",
    a.damage === "yes"
      ? "Damage reported"
      : a.damage === "unsure"
        ? "Damage unknown"
        : "",
    a.working !== "yes" ? "Function needs review" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    trade_id: t.id,
    trade_answers: a,
    device_type: t.kind,
    model: t.model,
    storage: a.size || null,
    condition: a.grade,
    carrier: a.unlocked === "yes" ? "Unlocked" : a.unlocked || null,
    defects: flags || null,
    referral_tag: t.referral || null,
    assessment: [
      t.category,
      !t.id ? "Other device" : "",
      flags,
      "Ownership/paid off: " + a.owned,
      t.spec,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
export function ceiling(
  resale: number,
  travel: number,
  repairs: number,
  profit: number,
) {
  return resale - travel - repairs - profit;
}
