/* Spanish for the short, repeated words used in listings. A sentence the owner
   wrote freely stays as written unless every part of it is known here. */
const WORDS: Record<string, string> = {
  "like new": "Como nuevo", excellent: "Excelente", good: "Bueno", fair: "Aceptable", "for parts": "Para piezas", new: "Nuevo",
  "like-new condition": "Como nuevo", "excellent condition": "En excelente estado", "good condition": "En buen estado", "fair condition": "En estado aceptable",
  glasses: "Gafas", case: "Estuche", charger: "Cargador", "charging case": "Estuche de carga", cable: "Cable", "charging cable": "Cable de carga", box: "Caja", "original box": "Caja original", controller: "Control", band: "Correa", "power cable": "Cable de corriente", "hdmi cable": "Cable HDMI", manual: "Manual",
  color: "Color", included: "Incluye", platform: "Plataforma", type: "Tipo", storage: "Almacenamiento", battery: "Batería", model: "Modelo", brand: "Marca", size: "Tamaño", memory: "Memoria", condition: "Estado", screen: "Pantalla", processor: "Procesador",
  black: "Negro", white: "Blanco", blue: "Azul", red: "Rojo", green: "Verde", gray: "Gris", grey: "Gris", silver: "Plateado", gold: "Dorado", pink: "Rosa", purple: "Morado",
  "glasses and case only": "Solo gafas y estuche", "case included": "Incluye estuche", "box included": "Incluye caja", "charger included": "Incluye cargador",
  "neutral band not included (lost)": "No incluye la banda neural (perdida)", "neutral band lost": "Se perdió la banda neural",
  "neutral band lost — not included": "Se perdió la banda neural, no se incluye", "neutral band lost — glasses and case only, band not included": "Se perdió la banda neural: solo gafas y estuche, sin banda",
  "black ray-ban meta display glasses with case": "Gafas Ray-Ban Meta Display negras con estuche", "normal cosmetic wear": "Desgaste normal por uso", "ray-ban meta display": "Ray-Ban Meta Display",
  "portable tri-screen monitor": "Monitor portátil de tres pantallas", "fully working": "Funciona perfectamente", "tri-screen portable monitor; everything works as it should": "Monitor portátil de tres pantallas; todo funciona como debe",
  "star fox for nintendo switch 2, like-new condition": "Star Fox para Nintendo Switch 2, como nuevo", "nintendo switch 2": "Nintendo Switch 2",
  unlocked: "Liberado", "factory unlocked — no sim restrictions": "Liberado de fábrica, sin restricciones de SIM", "works perfectly": "Funciona perfectamente", "everything works": "Todo funciona", "no scratches": "Sin rayones", "small scratch": "Un rayón pequeño", "light scratches": "Rayones leves", "small scratch on the back": "Un rayón pequeño atrás",
  "inspect and test before paying": "Revisa y prueba antes de pagar", "cash only": "Solo efectivo", "austin-area pickup — exact location shared once a pickup is arranged": "Entrega en el área de Austin; acordamos el lugar por mensaje",
};
const one = (s: string) => {
  const k = s.trim().replace(/[.!]+$/, "").toLowerCase(), w = WORDS[k];
  if (w) return w;
  const c = /^(.+) (like new|excellent|good|fair) condition$/i.exec(s.trim().replace(/[.!]+$/, ""));
  return c ? `${c[1]}, ${WORDS[c[2].toLowerCase()].toLowerCase()}` : /^[\d.,\s]+(?:%|gb|tb|mm|in|")?$/i.test(k) ? s.trim() : null;
};
/** Spanish text, or null when any part is unknown (so nothing is half translated). */
export function toSpanish(text: string): string | null {
  const whole = one(text);
  if (whole) return whole;
  const parts = text.split(/(?<=[.!])\s+/);
  const done = parts.map((p) => one(p) ?? (p.includes(",") ? join(p.split(",").map(one)) : null));
  return parts.length && done.every(Boolean) ? done.join(". ") + (parts.length > 1 ? "." : "") : null;
}
const join = (x: (string | null)[]) => (x.every(Boolean) ? x.map((v, i) => (i ? v!.charAt(0).toLowerCase() + v!.slice(1) : v)).join(", ") : null);
