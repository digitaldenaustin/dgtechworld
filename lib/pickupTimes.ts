/* Days and times a buyer can suggest, in Austin time. A suggestion only:
   the owner confirms each one. Hours match the Google profile, 9 AM to 9 PM. */
export type Part = "morning" | "afternoon" | "evening";
export const PARTS: Record<Part, { en: string; es: string; hours: string; esHours: string; until: number }> = {
  morning: { en: "Morning", es: "En la mañana", hours: "9 AM to 12 PM", esHours: "9 a. m. a 12 p. m.", until: 11 },
  afternoon: { en: "Afternoon", es: "En la tarde", hours: "12 to 5 PM", esHours: "12 a 5 p. m.", until: 16 },
  evening: { en: "Evening", es: "En la noche", hours: "5 to 9 PM", esHours: "5 a 9 p. m.", until: 19 },
};
export type Day = { id: string; en: string; es: string; hour: number };
const TZ = "America/Chicago";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const name = (d: Date, lang: string) => cap(new Intl.DateTimeFormat(lang, { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(d));
export const partsFor = (d?: Day) => (Object.keys(PARTS) as Part[]).filter((k) => !d || d.hour < PARTS[k].until);
/** The next six days with time left. `hour` is the Austin hour for today, 0 for later days. */
export function pickupDays(now: Date): Day[] {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + i, 12));
    return { id: d.toISOString().slice(0, 10), en: i === 0 ? "Today" : i === 1 ? "Tomorrow" : name(d, "en-US"), es: i === 0 ? "Hoy" : i === 1 ? "Mañana" : name(d, "es-US"), hour: i ? 0 : p.hour };
  }).filter((d) => partsFor(d).length).slice(0, 6);
}
/** Always the real date, so "Tomorrow" is never read a day late. */
export function pickupLabel(day: string, part: Part, es: boolean) {
  const d = new Date(day + "T12:00:00Z"), x = PARTS[part];
  return es ? `${name(d, "es-US")}, ${x.es.toLowerCase()} (${x.esHours})` : `${name(d, "en-US")}, ${x.en.toLowerCase()} (${x.hours})`;
}
