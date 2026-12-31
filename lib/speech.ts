/* Turns "paid two hundred, sell for 320, battery 91%" into numbers. English and
   Spanish. Pure functions: nothing is sent anywhere. */
const W: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const names = Object.keys(W).join("|");
const spelled = new RegExp(`\\b(?:${names})(?:[\\s-]+(?:and\\s+)?(?:${names}|hundred|thousand))*\\b`, "gi");
export const digits = (t: string) =>
  t.replace(spelled, (m) => {
    const l = m.toLowerCase().split(/[\s-]+/).filter((w) => w !== "and");
    if (l.length === 1 && l[0] === "one") return m;
    let total = 0, c = 0;
    for (const w of l) {
      if (w === "hundred") c = (c || 1) * 100;
      else if (w === "thousand") { total += (c || 1) * 1000; c = 0; }
      else { const n = W[w]; c = c && n >= 10 && c < 100 && (c < 20 || c % 10) ? c * 100 + n : c + n; }
    }
    return String(total + c);
  });
const FILL = "(?:\\s+(?:me|it|them|for|at|is|was|about|around|only|just|price|to|lo|la|en|por|a|de|unos|como|es))*";
const NUM = "\\s*[:=]?\\s*\\$?\\s*(\\d+(?:\\.\\d{1,2})?)(?![\\d.]*\\s*(?:gb|tb|gigs?|%|percent|por ciento))(?:\\s*(?:dollars|bucks|d[oó]lares))?";
const COST = "paid|bought|cost|got it|pagu[eé]|cost[oó]|compr[eé]";
const PRICE = "sell|selling|ask|asking|price|list|want|vend[oe]r?|v[eé]nde(?:lo|la)|pido|precio";
const phrase = (k: string) => new RegExp(`(?<![\\p{L}])(?:${k})${FILL}${NUM}`, "giu");
export type Said = { cost: string | null; price: string | null; storage: string; battery: string; unlocked: boolean; rest: string };
export function parseSaid(text: string): Said {
  const t = digits(text || "").replace(/(\d),(\d{3})\b/g, "$1$2");
  const last = (k: string) => { let x: string | null = null; for (const m of t.matchAll(phrase(k))) x = m[1]; return x; };
  const size = /\b(\d+)\s*(gb|gigs?|gigabytes?|tb|terabytes?)\b/i.exec(t);
  const battery = /(?:battery|bater[ií]a)[^\d,.;]{0,24}(\d{2,3})\s*(?:%|percent|por ciento)?/i.exec(t);
  // What is left is safe to show buyers: the amounts are taken out.
  const rest = t.replace(phrase(COST), "").replace(phrase(PRICE), "")
    .split(/[,.;\n]+/).map((x) => x.replace(/^\s*(?:and|y|no|i|yo)\b\s*/i, "").trim()).filter((x) => x.length > 1 && !/^(?:i|it|no|firm)$/i.test(x)).join(", ");
  return { cost: last(COST), price: last(PRICE),
    storage: size ? size[1] + (/^t/i.test(size[2]) ? "TB" : "GB") : "",
    battery: battery && +battery[1] <= 100 ? battery[1] + "%" : "",
    unlocked: /\bunlocked\b|desbloquead|liberad/i.test(t) && !/not unlocked|no (?:est[aá] )?(?:desbloquead|liberad)|\blocked to\b/i.test(t), rest };
}
/** "$1,200.50" to cents. null = empty, NaN = not an amount. */
export function amount(s: string): number | null {
  const v = s.replace(/[$,\s]/g, "");
  if (!v) return null;
  return /^\d{1,6}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : NaN;
}
