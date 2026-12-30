/* Which waiting buyers want a device the owner has. Pure functions, no sending. */
export type Waiting = {
  id: string; customer_name: string; contact: string; wanted: string; category: string | null;
  max_price_cents: number | null; lang: string; created_at: string; notes: string | null; condition_text: string | null;
};
export type Stock = {
  id: string; title: string; brand: string | null; model: string | null; category: string | null;
  storage: string | null; price_cents: number | null; status: string; is_published: boolean;
};
const tokens = (s: string) =>
  s.toLowerCase().replace(/(\d)\s*(gb|tb)\b/g, "$1$2").split(/[^a-z0-9]+/).filter(Boolean);
/** Every word the buyer wrote must describe the device, so "iPhone 15" never
 *  matches a 14. Longest wait first. Over-budget buyers are listed apart. */
export function waitingFor(p: Stock, people: Waiting[]) {
  const words = new Set(tokens([p.title, p.brand, p.model, p.category, p.storage].filter(Boolean).join(" ")));
  const fit = people
    .filter((x) => {
      const want = tokens(x.wanted);
      return want.length > 0 && want.every((w) => words.has(w)) && (!x.category || !p.category || x.category === p.category);
    })
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const over = (x: Waiting) => x.max_price_cents != null && p.price_cents != null && p.price_cents > x.max_price_cents;
  return { ready: fit.filter((x) => !over(x)), overBudget: fit.filter(over) };
}
export const isEmail = (contact: string) => contact.includes("@");
export const smsTo = (contact: string, body: string) => {
  const d = contact.replace(/\D/g, "");
  return `sms:${d.length === 10 ? "+1" + d : "+" + d}?&body=${encodeURIComponent(body)}`;
};
export function draftMessage(x: Waiting, p: Stock) {
  const first = x.customer_name.trim().split(/\s+/)[0];
  const what = p.title + (p.price_cents ? `, $${p.price_cents / 100}` : "");
  // Only a device that is not on the site yet can be offered "before we list it".
  return x.lang === "es"
    ? `¡Hola ${first}! Somos DigitalDen. Nos llegó lo que buscabas: ${what}. ¿Quieres verlo${p.is_published ? "" : " antes de publicarlo"}? Puedes probarlo antes de pagar. Si ya no lo buscas, responde NO y no te escribimos más.`
    : `Hi ${first}! It’s DigitalDen. The device you asked for just came in: ${what}. Want to see it${p.is_published ? "" : " before we list it"}? You can test it before you pay. If you’re no longer looking, reply NO and we won’t message you again.`;
}
