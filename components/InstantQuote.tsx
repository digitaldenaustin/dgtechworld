"use client";
import { useMemo, useState } from "react";
import { Banknote, ClipboardCheck, Copy, Check, MessageSquareText, Phone, Mail, ShieldCheck } from "lucide-react";
import { FacebookIcon, InstagramIcon } from "./ContactIcons";
import { useLang } from "./Language";

/* Original, conservative DigitalDen buy ranges (Like New, unlocked, base
   storage). Not copied from any competitor. Final offer is set only after
   in-person inspection — see terms below. Owner can tune these numbers. */
type Model = { name: string; low: number; high: number; storage: string[] };
type Group = { en: string; es: string; phone: boolean; models: Model[] };
const PHONE_STORAGE = ["64GB", "128GB", "256GB", "512GB", "1TB"];
const CATALOG: Group[] = [
  { en: "iPhone", es: "iPhone", phone: true, models: [
    { name: "iPhone 16 Pro Max", low: 380, high: 450, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 16 Pro", low: 340, high: 410, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 16 / 16 Plus", low: 290, high: 360, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 15 Pro Max", low: 315, high: 385, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 15 / 15 Plus", low: 215, high: 275, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 14 Pro Max", low: 235, high: 295, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 14 / 14 Plus", low: 155, high: 205, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 13", low: 125, high: 170, storage: PHONE_STORAGE.slice(1) },
    { name: "iPhone 12", low: 75, high: 110, storage: PHONE_STORAGE },
    { name: "iPhone 11", low: 40, high: 65, storage: PHONE_STORAGE },
  ]},
  { en: "Samsung / Pixel", es: "Samsung / Pixel", phone: true, models: [
    { name: "Galaxy S24 Ultra", low: 295, high: 375, storage: PHONE_STORAGE.slice(1) },
    { name: "Galaxy S24 / S24+", low: 195, high: 260, storage: PHONE_STORAGE.slice(1) },
    { name: "Galaxy S23 Ultra", low: 215, high: 285, storage: PHONE_STORAGE.slice(1) },
    { name: "Galaxy Z Fold 5", low: 245, high: 325, storage: PHONE_STORAGE.slice(1) },
    { name: "Galaxy Z Flip 5", low: 140, high: 195, storage: PHONE_STORAGE.slice(1) },
    { name: "Pixel 9 Pro / XL", low: 235, high: 305, storage: PHONE_STORAGE.slice(1) },
    { name: "Pixel 8 Pro", low: 165, high: 225, storage: PHONE_STORAGE.slice(1) },
  ]},
  { en: "iPad / Tablet", es: "iPad / Tableta", phone: false, models: [
    { name: "iPad Pro M4", low: 345, high: 445, storage: PHONE_STORAGE.slice(1) },
    { name: "iPad Air M2", low: 215, high: 285, storage: PHONE_STORAGE.slice(1) },
    { name: "iPad (10th gen)", low: 115, high: 160, storage: ["64GB", "256GB"] },
    { name: "iPad mini 6", low: 155, high: 210, storage: ["64GB", "256GB"] },
  ]},
  { en: "MacBook / Laptop", es: "MacBook / Portátil", phone: false, models: [
    { name: "MacBook Pro 14\" M3", low: 640, high: 795, storage: ["512GB", "1TB"] },
    { name: "MacBook Air M2 / M3", low: 315, high: 405, storage: ["256GB", "512GB", "1TB"] },
    { name: "MacBook Air M1", low: 215, high: 285, storage: ["256GB", "512GB"] },
    { name: "Gaming laptop (RTX)", low: 240, high: 390, storage: ["512GB", "1TB"] },
  ]},
  { en: "Console", es: "Consola", phone: false, models: [
    { name: "PlayStation 5 (Disc)", low: 215, high: 265, storage: ["825GB", "1TB Slim"] },
    { name: "PlayStation 5 (Digital)", low: 175, high: 225, storage: ["825GB", "1TB Slim"] },
    { name: "Xbox Series X", low: 195, high: 245, storage: ["1TB"] },
    { name: "Xbox Series S", low: 105, high: 145, storage: ["512GB", "1TB"] },
    { name: "Nintendo Switch 2", low: 215, high: 275, storage: ["256GB"] },
    { name: "Nintendo Switch OLED", low: 125, high: 165, storage: ["64GB"] },
  ]},
  { en: "Watch / Audio", es: "Reloj / Audio", phone: false, models: [
    { name: "Apple Watch Ultra 2", low: 215, high: 285, storage: ["49mm"] },
    { name: "Apple Watch Series 9 / 10", low: 105, high: 150, storage: ["41/42mm", "45/46mm"] },
    { name: "AirPods Max", low: 125, high: 170, storage: ["—"] },
    { name: "AirPods Pro (2nd gen)", low: 50, high: 75, storage: ["—"] },
  ]},
];
const CONDITIONS = [
  { key: "like-new", factor: 1, en: "Like New", es: "Como nuevo",
    enDef: "No scratches or dents, battery 90%+, everything works, original parts.",
    esDef: "Sin rayones ni golpes, batería 90%+, todo funciona, piezas originales." },
  { key: "good", factor: 0.82, en: "Good", es: "Bueno",
    enDef: "Light scratches, battery 85%+, everything works, no cracks.",
    esDef: "Rayones leves, batería 85%+, todo funciona, sin grietas." },
  { key: "fair", factor: 0.62, en: "Fair", es: "Regular",
    enDef: "Visible wear, dents or scratches, battery below 85%, still fully working.",
    esDef: "Desgaste visible, golpes o rayones, batería menor a 85%, aún funciona." },
  { key: "damaged", factor: 0.35, en: "Damaged", es: "Dañado",
    enDef: "Cracked screen/back, faulty parts, liquid damage or missing parts. Manual review may apply.",
    esDef: "Pantalla/tapa rota, fallas, daño por líquido o piezas faltantes. Puede requerir revisión manual." },
] as const;
const CARRIERS = [
  { key: "unlocked", factor: 1, en: "Unlocked (all carriers)", es: "Liberado (todas las compañías)" },
  { key: "carrier", factor: 0.92, en: "AT&T / T-Mobile / Verizon", es: "AT&T / T-Mobile / Verizon" },
  { key: "wifi", factor: 1, en: "Wi-Fi only / no carrier", es: "Solo Wi-Fi / sin compañía" },
  { key: "locked", factor: 0, en: "Locked, financed or unpaid", es: "Bloqueado, financiado o sin pagar" },
] as const;
const STORAGE_BONUS: Record<string, number> = {
  "64GB": 0, "128GB": 0, "256GB": 20, "512GB": 45, "1TB": 80,
};
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

export function InstantQuote() {
  const es = useLang().lang === "es";
  const t = (en: string, sp: string) => (es ? sp : en);
  const [group, setGroup] = useState(0);
  const [modelIdx, setModelIdx] = useState(0);
  const [storage, setStorage] = useState("");
  const [carrier, setCarrier] = useState<string>("unlocked");
  const [condition, setCondition] = useState<string>("good");
  const [owned, setOwned] = useState(false);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);

  const g = CATALOG[group];
  const model = g.models[Math.min(modelIdx, g.models.length - 1)];
  const storageValue = model.storage.includes(storage) ? storage : model.storage[0];
  const cond = CONDITIONS.find((c) => c.key === condition) ?? CONDITIONS[1];
  const car = CARRIERS.find((c) => c.key === carrier) ?? CARRIERS[0];

  const quote = useMemo(() => {
    if (!owned || car.factor === 0) return null;
    const bonus = STORAGE_BONUS[storageValue] ?? 0;
    const f = cond.factor * (g.phone ? car.factor : 1);
    return {
      low: round5((model.low + bonus) * f),
      high: round5((model.high + bonus) * f),
    };
  }, [owned, car, cond, g.phone, model, storageValue]);

  const quoteText = quote
    ? `Hi DigitalDen! My instant estimate: ${model.name} · ${storageValue} · ${es ? car.es : car.en} · ${es ? cond.es : cond.en} — $${quote.low}–$${quote.high} estimated cash. I understand the final price is confirmed after in-person inspection. I'd like to arrange a meetup in Austin.`
    : `Hi DigitalDen! I'd like a personal review for my ${model.name} · ${storageValue}.`;
  const copyQuote = async () => {
    try { await navigator.clipboard.writeText(quoteText); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  };
  const contactBtn = "flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition";
  const select = "input";
  const label = "grid gap-1.5 text-sm font-semibold";
  return (
    <section aria-labelledby="instant-quote" className="card mt-7 p-4 sm:p-7">
      <p className="eyebrow">{t("Instant estimate · No obligation", "Estimación instantánea · Sin compromiso")}</p>
      <h2 id="instant-quote" className="mt-2 text-2xl font-bold tracking-tight">
        {t("What's your device worth?", "¿Cuánto vale tu dispositivo?")}
      </h2>
      <p className="muted mt-1 text-sm leading-6">
        {t("Pick your device to see an estimated cash range in seconds. This is an estimate only — your final offer is confirmed after in-person inspection.",
           "Elige tu dispositivo y ve un rango estimado en efectivo en segundos. Es solo una estimación — la oferta final se confirma tras la inspección en persona.")}
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className={label}>{t("1. Device type", "1. Tipo de dispositivo")}
          <select className={select} value={group} onChange={(e) => { setGroup(Number(e.target.value)); setModelIdx(0); setShown(false); }}>
            {CATALOG.map((x, i) => <option key={x.en} value={i}>{es ? x.es : x.en}</option>)}
          </select></label>
        <label className={label}>{t("2. Model", "2. Modelo")}
          <select className={select} value={modelIdx} onChange={(e) => { setModelIdx(Number(e.target.value)); setShown(false); }}>
            {g.models.map((m, i) => <option key={m.name} value={i}>{m.name}</option>)}
          </select></label>
        <label className={label}>{t("3. Storage / size", "3. Almacenamiento / tamaño")}
          <select className={select} value={storageValue} onChange={(e) => { setStorage(e.target.value); setShown(false); }}>
            {model.storage.map((s) => <option key={s} value={s}>{s}</option>)}
          </select></label>
        <label className={label}>{t("4. Carrier / connectivity", "4. Compañía / conexión")}
          <select className={select} value={carrier} onChange={(e) => { setCarrier(e.target.value); setShown(false); }}>
            {CARRIERS.map((c) => <option key={c.key} value={c.key}>{es ? c.es : c.en}</option>)}
          </select></label>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">{t("5. Condition (best to worst)", "5. Estado (de mejor a peor)")}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {CONDITIONS.map((c) => (
            <label key={c.key} className="cursor-pointer">
              <input type="radio" name="quote-condition" value={c.key} className="sr-only peer"
                checked={condition === c.key}
                onChange={() => { setCondition(c.key); setShown(false); }} />
              <span className="block h-full rounded-xl border border-slate-200 px-3.5 py-3 peer-checked:bg-blue-50 peer-checked:border-blue-600 peer-focus-visible:ring-2">
                <strong className="block text-sm">{es ? c.es : c.en}</strong>
                <span className="muted mt-0.5 block text-[13px] leading-5">{es ? c.esDef : c.enDef}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm leading-6">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={owned}
          onChange={(e) => { setOwned(e.target.checked); setShown(false); }} />
        {t("I own this device. It is not lost, stolen, financed, or locked to an account or company.",
           "Este dispositivo es mío. No es perdido, robado, financiado ni bloqueado por una cuenta o empresa.")}
      </label>

      <button type="button" className="btn mt-5 w-full sm:w-auto" disabled={!owned}
        onClick={() => setShown(true)}>
        <Banknote size={18} /> {t("See my estimate", "Ver mi estimación")}
      </button>
      {!owned && (
        <p className="muted mt-2 text-[13px]">
          {t("Confirm ownership above to see the estimate.", "Confirma la propiedad arriba para ver la estimación.")}
        </p>
      )}

      {shown && (
        <div role="status" className="mt-5 overflow-hidden rounded-3xl bg-slate-950 p-5 text-white shadow-xl sm:p-7">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {t("Your instant estimate", "Tu estimación instantánea")}
          </p>
          {quote ? (
            <>
              <p className="mt-3 text-sm text-slate-300">{model.name} · {storageValue} · {es ? car.es : car.en} · {es ? cond.es : cond.en}</p>
              <p className="mt-1 text-5xl font-black tracking-tight sm:text-6xl">
                ${quote.low}–${quote.high}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-300">
                {t("Estimated cash — final price confirmed after in-person inspection.", "Efectivo estimado — precio final confirmado tras inspección en persona.")}
              </p>
            </>
          ) : (
            <p className="mt-3 font-semibold leading-6">
              {t("No instant estimate for locked or financed devices. Pay it off and unlock it first — or message us below for a personal review.", "Sin estimación instantánea para dispositivos bloqueados o financiados. Págalo y libéralo primero, o escríbenos abajo para revisión personal.")}
            </p>
          )}
          <p className="mt-4 text-sm text-slate-300">
            {t("One tap to send us this quote and arrange your Austin meetup:", "Un toque para enviarnos esta cotización y acordar tu encuentro en Austin:")}
          </p>
          <div className="mt-3 grid gap-2.5">
            <button type="button" onClick={copyQuote} className={`${contactBtn} bg-white hover:bg-slate-200`} style={{ color: "#020617" }}>
              {copied ? <Check size={18} /> : <Copy size={18} />}
              {copied ? t("Quote copied!", "¡Cotización copiada!") : t("Copy my quote", "Copiar mi cotización")}
            </button>
            <a href={`sms:+15125937387?&body=${encodeURIComponent(quoteText)}`} className={`${contactBtn} bg-blue-600 text-white hover:bg-blue-500`}>
              <MessageSquareText size={20} /><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{t("Text message", "Mensaje de texto")}</span><span className="block">(512) 593-7387</span></span>
            </a>
            <a href="tel:+15125937387" className={`${contactBtn} bg-slate-800 text-white hover:bg-slate-700`}>
              <Phone size={20} /><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{t("Call us", "Llámanos")}</span><span className="block">(512) 593-7387</span></span>
            </a>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a aria-label="Message DigitalDen on Instagram @shopdigitaldenatx" href="https://instagram.com/shopdigitaldenatx" target="_blank" rel="noreferrer" className={`${contactBtn} bg-gradient-to-r from-fuchsia-600 to-orange-500 text-white hover:opacity-90`}>
                <InstagramIcon size={20} /><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">Instagram</span><span className="block">@shopdigitaldenatx</span></span>
              </a>
              <a aria-label="Message DigitalDen on Facebook ShopDigitalDen" href="https://facebook.com/ShopDigitalDen" target="_blank" rel="noreferrer" className={`${contactBtn} bg-[#1877f2] text-white hover:opacity-90`}>
                <FacebookIcon size={20} /><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">Facebook</span><span className="block">ShopDigitalDen</span></span>
              </a>
            </div>
            <a href={`mailto:digitaldenaustin@gmail.com?subject=${encodeURIComponent("DigitalDen instant quote")}&body=${encodeURIComponent(quoteText)}`} className={`${contactBtn} border border-slate-600 text-white hover:bg-slate-800`}>
              <Mail size={20} /><span className="text-left leading-tight"><span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">{t("Email", "Correo")}</span><span className="block break-all">digitaldenaustin@gmail.com</span></span>
            </a>
          </div>
          <p className="mt-3 text-center text-[13px] text-slate-400">
            {t("Copy the quote, then paste it into Instagram or Facebook.", "Copia la cotización y pégala en Instagram o Facebook.")}
          </p>
        </div>
      )}

      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="flex items-center gap-2 font-bold">
          <ClipboardCheck size={18} className="text-blue-700" />
          {t("Quote terms — please read", "Términos de la cotización — por favor lee")}
        </h3>
        <ul className="muted mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6">
          {(es ? [
            "Esto es solo una estimación, no una oferta garantizada ni un compromiso de compra.",
            "El precio final puede cambiar tras la inspección en persona, según el estado real, la salud de la batería, el funcionamiento, el historial de reparaciones, las piezas originales y la elegibilidad del dispositivo.",
            "Si el estado real es mejor o peor que el seleccionado (Como nuevo → Bueno → Regular → Dañado), la oferta final sube o baja según corresponda.",
            "Pagamos en efectivo solo después de inspeccionar y probar el dispositivo contigo, en un encuentro acordado en el área de Austin. Sin envío por correo.",
            "Sin compromiso: puedes rechazar la oferta final y quedarte con tu dispositivo.",
            "Solo compramos dispositivos tuyos, pagados por completo y sin bloqueos de cuenta (iCloud/Google), compañía o empresa. Trae identificación y prueba de propiedad si la tienes; respalda y borra tus datos antes del encuentro.",
            "Los dispositivos dañados, con fallas o no listados pueden requerir revisión manual y no tener estimación instantánea.",
            "Las estimaciones pueden cambiar en cualquier momento según la demanda y el inventario.",
          ] : [
            "This is an estimate only — not a guaranteed offer and not a promise to buy.",
            "The final price may change after in-person inspection, depending on the actual condition, battery health, full functionality, repair history, original parts, and device eligibility.",
            "If the real condition is better or worse than selected (Like New → Good → Fair → Damaged), the final offer moves up or down accordingly.",
            "Cash is paid only after we inspect and test the device with you, at an agreed Austin-area meetup. No mail-in shipping.",
            "No obligation: you may decline the final offer and keep your device.",
            "We only buy devices you own, fully paid off, with no account (iCloud/Google), carrier, or company locks. Bring ID and proof of ownership if available; back up and erase your data before the meetup.",
            "Damaged, faulty, or unlisted devices may need manual review and may not get an instant estimate.",
            "Estimates can change at any time based on demand and current inventory.",
          ]).map((line) => <li key={line}>{line}</li>)}
        </ul>
        <p className="muted mt-3 flex items-center gap-2 text-[13px]">
          <ShieldCheck size={16} className="shrink-0 text-emerald-700" />
          {t("Meet at a staffed public place. Exact location is shared once arranged.",
             "Encuentro en un lugar público con personal. La ubicación exacta se comparte al acordarlo.")}
        </p>
      </div>
    </section>
  );
}
