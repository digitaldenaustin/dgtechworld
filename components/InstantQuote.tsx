"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, MessageSquareText } from "lucide-react";
import { db, dollars } from "@/lib/buyback";
import { smsLink } from "@/lib/brand";
import { logActivity } from "@/lib/activity";
import { empty, mayQuote, type Answers, type Option, type Request } from "@/lib/trade";
import { newestFirst, usePrices } from "@/lib/usePrices";
import { useLang } from "./Language";
import { SaveQuote, goodThrough } from "./SaveQuote";
import { SellForm } from "./SellForm";

/* The one quote form. Ranges come only from admin pricing. Any crack, issue,
   lock, "not sure", unlisted or unpriced device shows no price: it is priced
   in person. */
const TYPES = [
  { key: "iPhone", category: "iPhones", kind: "Phone" },
  { key: "Samsung", category: "Samsung", kind: "Phone" },
  { key: "PS5", category: "Consoles", kind: "Gaming console" },
  { key: "MacBook", category: "MacBooks", kind: "Laptop" },
  { key: "Other", category: "Other", kind: "Other" },
] as const;
type TypeKey = (typeof TYPES)[number]["key"];
const GRADES = [
  { key: "Premium", en: "Like New", es: "Como nuevo", enDef: "No scratches or dents, battery 90% or more.", esDef: "Sin rayones ni golpes, batería al 90 % o más." },
  { key: "Excellent", en: "Excellent", es: "Excelente", enDef: "Near-perfect, battery 90% or more.", esDef: "Casi perfecto, batería al 90 % o más." },
  { key: "Good", en: "Good", es: "Bueno", enDef: "Light scratches, battery 85% or more, no cracks.", esDef: "Rayones leves, batería al 85 % o más, sin grietas." },
  { key: "Fair", en: "Fair", es: "Aceptable", enDef: "Dents, heavy wear or battery below 85%. Priced in person.", esDef: "Golpes, mucho desgaste o batería por debajo del 85 %. Precio en persona." },
  { key: "Damaged", en: "Damaged", es: "Dañado", enDef: "Cracks, faulty parts or liquid damage. Priced in person.", esDef: "Grietas, fallas o daño por líquido. Precio en persona." },
] as const;
type Saved = { trade_id: string; model: string; answers: Answers; low: number; high: number; expires_at: string };
type YesNo = "unlocked" | "working" | "back" | "damage" | "owned";
const QUESTIONS: { key: YesNo; good: "yes" | "no"; phone?: boolean; en: string; es: string; enShort: string; esShort: string }[] = [
  { key: "unlocked", good: "yes", phone: true, en: "Unlocked for all carriers?", es: "¿Liberado para todas las compañías?", enShort: "Unlocked", esShort: "Liberado" },
  { key: "working", good: "yes", en: "Does everything work?", es: "¿Funciona todo?", enShort: "Everything works", esShort: "Todo funciona" },
  { key: "back", good: "no", phone: true, en: "Any cracks, front or back?", es: "¿Tiene grietas, delante o detrás?", enShort: "Cracks", esShort: "Grietas" },
  { key: "damage", good: "no", en: "Any damage, repairs, liquid or missing parts?", es: "¿Daños, reparaciones, líquido o piezas faltantes?", enShort: "Damage or repairs", esShort: "Daños o reparaciones" },
  { key: "owned", good: "yes", en: "Yours, paid off and no account locks?", es: "¿Es tuyo, pagado y sin bloqueos de cuenta?", enShort: "Paid off, no locks", esShort: "Pagado, sin bloqueos" },
];
const ZONES = ["Sunset Valley", "Round Rock", "Cedar Park", "Georgetown", "Pflugerville", "Leander", "Manor", "San Marcos"];
const OTHER = "__other";

export function InstantQuote({ initial = "iPhone" }: { initial?: TypeKey }) {
  const { lang } = useLang();
  const es = lang === "es";
  const t = (en: string, sp: string) => (es ? sp : en);
  const [now] = useState(() => Date.now());
  const { prices, status: priced } = usePrices();
  const [list, setList] = useState<Option[]>([]);
  const [listed, setStatus] = useState<"loading" | "ready" | "offline">("loading");
  // Wait for prices too, so a priced phone never flashes "decided in person".
  const status = listed === "ready" && priced === "loading" ? "loading" : listed;
  const [type, setType] = useState<TypeKey>(initial);
  const [modelId, setModelId] = useState("");
  const [other, setOther] = useState("");
  const [a, setAnswers] = useState<Answers>(empty());
  const [meet, setMeet] = useState("");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [ended, setEnded] = useState(false);
  const [ref, setRef] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await db()?.rpc("trade_options");
        if (!live) return;
        if (!r?.data?.length) throw Error();
        const rows = r.data as Option[];
        setList(rows);
        setStatus("ready");
        const q = new URLSearchParams(location.search);
        const wanted = rows.find((x) => x.model === q.get("model"));
        const found = wanted && TYPES.find((x) => x.category === wanted.category);
        if (wanted && found) {
          setType(found.key);
          setModelId(wanted.id);
        }
        const savedId = q.get("quote") || "";
        if (/^[0-9a-f-]{36}$/i.test(savedId)) {
          const s = (await db()?.rpc("get_saved_quote", { p_id: savedId }))?.data?.[0] as Saved | undefined;
          if (!live) return;
          const row = s && rows.find((x) => x.id === s.trade_id);
          const kind = row && TYPES.find((x) => x.category === row.category);
          if (s && row && kind) {
            setSaved(s);
            setType(kind.key);
            setModelId(row.id);
            setAnswers({ ...empty(), ...s.answers });
          } else setEnded(true);
        }
        const tag = q.get("ref") || "";
        if (/^[\w-]{1,32}$/.test(tag)) setRef(tag);
      } catch {
        if (live) setStatus("offline");
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const info = TYPES.find((x) => x.key === type)!;
  const models = useMemo(
    () =>
      (status === "ready" ? list : [])
        .filter((x) => x.category === info.category && (type !== "PS5" || /ps5|playstation 5/i.test(x.model)))
        .sort(newestFirst),
    [list, status, info.category, type],
  );
  const choice = models.find((x) => x.id === modelId);
  const typed = type === "Other" || modelId === OTHER || status === "offline" || (status === "ready" && !models.length);
  const isPhone = info.kind === "Phone";
  const sizes = (!typed && choice?.sizes) || [];
  const name = typed
    ? type === "Other" || other.trim().toLowerCase().startsWith(type.toLowerCase())
      ? other.trim()
      : other.trim() && `${type} ${other.trim()}`
    : (choice?.model ?? "");
  const price = !typed && choice ? prices.find((p) => p.id === choice.id) : undefined;
  const questions = QUESTIONS.filter((q) => !q.phone || isPhone);

  const needed = [name, ...(sizes.length ? [a.size] : []), ...questions.map((q) => a[q.key]), a.grade];
  const done = needed.filter(Boolean).length;
  const complete = done === needed.length;
  const issue =
    a.size === "unsure" || a.grade === "Fair" || a.grade === "Damaged" || questions.some((q) => a[q.key] && a[q.key] !== q.good);
  /* A saved quote keeps its range until it ends, for the same phone and answers.
     If prices went up since, the seller gets the better range. */
  const same = !!saved && !!choice && saved.trade_id === choice.id && Date.parse(saved.expires_at) > now &&
    (Object.keys(a) as (keyof Answers)[]).every((k) => (saved.answers[k] ?? "") === a[k]);
  const held = same && (!price || saved!.high >= price.high) ? saved : null;
  const best = held ?? price;
  const quote = complete && best && !issue && mayQuote(choice, a) ? { low: best.low, high: best.high } : null;
  const range = (p: { low: number; high: number }) => `${dollars(p.low)}–${dollars(p.high)}`;

  const grade = GRADES.find((g) => g.key === a.grade);
  const device = name + (a.size && a.size !== "unsure" ? " " + a.size : "");
  const answer = (v: string, sp: boolean) => (v === "yes" ? (sp ? "sí" : "yes") : v === "no" ? "no" : sp ? "no sé" : "not sure");
  function message(sp: boolean) {
    if (!grade) return "";
    return [
      quote
        ? (sp ? "¡Hola DigitalDen! Quiero vender mi " : "Hi DigitalDen! I want to sell my ") + device + "."
        : (sp ? "¡Hola DigitalDen! Quiero que revisen mi " : "Hi DigitalDen! Please review my ") + device + ".",
      quote
        ? (sp ? "Estimación de la web: " : "Website estimate: ") + range(quote) + "." + (held ? (sp ? ` Guardada, vale hasta el ${goodThrough(held.expires_at, true)}.` : ` Saved quote, good through ${goodThrough(held.expires_at, false)}.`) : "")
        : sp
          ? "Entiendo que el precio se decide en persona al revisarlo. Puedo enviar fotos antes."
          : "I understand the price is decided in person after you inspect it. I can send photos first.",
      (sp ? "Estado: " + grade.es : "Condition: " + grade.en) +
        ". " +
        questions.map((q) => `${sp ? q.esShort : q.enShort}: ${answer(a[q.key], sp)}`).join(". ") +
        ".",
      (meet === "text"
        ? sp ? "Me gustaría acordar el lugar por mensaje. " : "I would like to agree on a place by text. "
        : meet
          ? sp ? `Prefiero la zona de intercambio de la policía de ${meet}. ` : `I prefer the ${meet} police exchange zone. `
          : "") + (sp ? "¿Qué día podemos vernos?" : "What day works to meet?"),
    ].join("\n");
  }
  const text = complete ? message(es) : "";
  const summary =
    complete && grade
      ? [device, quote ? (held ? "Saved quote " : "Estimate ") + range(quote) : "Price in person", grade.en,
          ...questions.filter((q) => a[q.key] !== q.good).map((q) => `${q.enShort}: ${answer(a[q.key], false)}`),
          a.size === "unsure" ? "Storage: not sure" : "", meet && meet !== "text" ? "Meet: " + meet : "",
        ].filter(Boolean).join(" · ")
      : "";
  /* Tell the owner once the customer pauses on a finished quote, so typing a
     model name or changing an answer does not send several alerts. */
  useEffect(() => {
    if (!summary) return;
    const id = setTimeout(() => logActivity("quote", summary), 2500);
    return () => clearTimeout(id);
  }, [summary]);

  const reset = () => {
    setAnswers(empty());
    setModelId("");
    setOther("");
  };
  const set = (p: Partial<Answers>) => {
    setAnswers((prev) => ({ ...prev, ...p }));
    setCopied(false);
  };
  const seg = (key: keyof Answers, options: [string, string][], cls: string) => (
    <div className={cls}>
      {options.map(([value, label]) => (
        <label key={value} className="relative cursor-pointer">
          <input type="radio" name={key} value={value} checked={a[key] === value} onChange={() => set({ [key]: value })}
            className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          <span className="flex min-h-[46px] items-center justify-center rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-center text-[15px] font-semibold leading-tight peer-checked:border-[#1d4ed8] peer-checked:bg-[#eff4ff] peer-checked:text-[#1d4ed8] peer-focus-visible:ring-2">
            {label}
          </span>
        </label>
      ))}
    </div>
  );
  const legend = "mb-2 block font-semibold";
  const request: Request = {
    id: typed ? null : (choice?.id ?? null),
    category: info.category, kind: typed ? info.kind : (choice?.kind ?? info.kind), model: name.slice(0, 95), answers: a, quote,
    spec: [meet && "Meet: " + (meet === "text" ? "decide by text" : meet), held && `Saved quote ${range(held)}, good through ${goodThrough(held.expires_at, false)}`].filter(Boolean).join(" · "), referral: ref,
  };

  return (
    <div id="instant-quote" className="mt-7 grid scroll-mt-28 items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)] lg:gap-11">
      <form onSubmit={(e) => e.preventDefault()} className="grid min-w-0 gap-6">
        {ended && <p role="status" className="rounded-xl bg-[#eff4ff] p-4 font-semibold">{t("That saved quote has ended. Here are today’s prices.", "Esa estimación guardada ya terminó. Estos son los precios de hoy.")}</p>}
        <fieldset className="min-w-0">
          <legend className={legend}>{t("What are you selling?", "¿Qué quieres vender?")}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {TYPES.map((x) => (
              <label key={x.key} className="relative cursor-pointer">
                <input type="radio" name="device-type" value={x.key} checked={type === x.key}
                  onChange={() => { setType(x.key); reset(); }}
                  className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                <span className="flex min-h-[46px] items-center justify-center rounded-xl border border-[#d0d5dd] px-2 text-[15px] font-semibold peer-checked:border-[#1d4ed8] peer-checked:bg-[#eff4ff] peer-checked:text-[#1d4ed8] peer-focus-visible:ring-2">
                  {x.key === "Other" ? t("Other", "Otro") : x.key}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {type !== "Other" && status !== "offline" && !(status === "ready" && !models.length) && (
          <label>
            <span className={legend}>{t("Which model?", "¿Qué modelo?")}</span>
            <select className="input !text-base" name="model" value={modelId} disabled={status === "loading"}
              onChange={(e) => { setModelId(e.target.value); set({ size: "" }); }}>
              <option value="">{status === "loading" ? t("Loading models…", "Cargando modelos…") : t("Choose a model", "Elige un modelo")}</option>
              {models.map((m) => {
                const p = prices.find((x) => x.id === m.id);
                return <option key={m.id} value={m.id}>{m.model}{p ? ` (${range(p)})` : ""}</option>;
              })}
              <option value={OTHER}>{t("Not listed", "No está en la lista")}</option>
            </select>
          </label>
        )}
        {typed && (
          <label>
            <span className={legend}>{t("Type your model", "Escribe tu modelo")}</span>
            <input className="input !text-base" name="other-model" value={other} maxLength={80} autoComplete="off"
              placeholder={t("Brand and model", "Marca y modelo")} onChange={(e) => { setOther(e.target.value); setCopied(false); }} />
          </label>
        )}
        {sizes.length > 0 && (
          <fieldset className="min-w-0">
            <legend className={legend}>{t("Storage", "Almacenamiento")}</legend>
            {seg("size", [...sizes.map((s): [string, string] => [s, s]), ["unsure", t("Not sure", "No sé")]], "flex flex-wrap gap-2 [&>label]:min-w-[84px]")}
          </fieldset>
        )}
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
          {questions.map((q) => (
            <fieldset key={q.key} className="min-w-0">
              <legend className={legend}>{es ? q.es : q.en}</legend>
              {seg(q.key, [["yes", t("Yes", "Sí")], ["no", "No"], ["unsure", t("Not sure", "No sé")]], "grid grid-cols-3 gap-2")}
            </fieldset>
          ))}
        </div>
        <fieldset className="min-w-0">
          <legend className={legend}>{t("What condition is it in?", "¿En qué estado está?")}</legend>
          <div className="grid gap-2">
            {GRADES.map((g) => (
              <label key={g.key} className="relative cursor-pointer">
                <input type="radio" name="grade" value={g.key} checked={a.grade === g.key} onChange={() => set({ grade: g.key })}
                  className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                <span className="block rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-[15px] leading-snug text-[#475467] peer-checked:border-[#1d4ed8] peer-checked:bg-[#eff4ff] peer-focus-visible:ring-2">
                  <strong className="block text-[#101828]">{es ? g.es : g.en}</strong>
                  {es ? g.esDef : g.enDef}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          <span className={legend}>{t("Where would you like to meet? (optional)", "¿Dónde prefieres vernos? (opcional)")}</span>
          <select className="input !text-base" name="meet" value={meet} onChange={(e) => { setMeet(e.target.value); setCopied(false); }}>
            <option value="">{t("No preference", "Sin preferencia")}</option>
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {t("Police exchange zone: ", "Zona de la policía: ")}{z}{z === "Sunset Valley" ? t(" (south Austin)", " (sur de Austin)") : ""}
              </option>
            ))}
            <option value="text">{t("Another place, decide by text", "Otro lugar, lo acordamos por mensaje")}</option>
          </select>
        </label>
      </form>
      <div className="min-w-0 lg:sticky lg:top-24">
        <div aria-live="polite" data-testid="quote" className="rounded-3xl bg-[#101828] p-5 text-white sm:p-7">
          {!complete ? (
            <>
              {issue ? (
                <>
                  <h2 className="text-2xl font-bold">{t("Price decided in person", "El precio se decide en persona")}</h2>
                  <p className="mt-1.5 text-[#d0d5dd]">{t("We’ll take a look at it with you and agree on a price together.", "Lo revisamos contigo y acordamos el precio juntos.")}</p>
                </>
              ) : price ? (
                <>
                  <p className="text-[#d0d5dd]">{choice!.model}</p>
                  <p className="my-1 text-[42px] font-extrabold leading-tight tracking-tighter xl:text-5xl">{range(price)}</p>
                  <p className="text-[#d0d5dd]">{t("For an unlocked, paid-off phone in good shape.", "Para un teléfono liberado, pagado y en buen estado.")}</p>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-bold">{t("Your cash estimate", "Tu estimación en efectivo")}</h2>
                  <p className="mt-1.5 text-[#d0d5dd]">
                    {typed || choice
                      ? t("We price this one personally. Answer the questions and send them by text.", "Este lo valoramos personalmente. Responde y envíalo por mensaje.")
                      : t("Choose your model to get started.", "Elige tu modelo para comenzar.")}
                  </p>
                </>
              )}
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#344054]">
                <div className="h-full bg-[#f59e0b]" style={{ width: `${(done / needed.length) * 100}%` }} />
              </div>
              <p className="mt-2 text-[#d0d5dd]">
                {needed.length - done === 1
                  ? t("1 answer left", "Falta 1 respuesta")
                  : t(`${needed.length - done} answers left`, `Faltan ${needed.length - done} respuestas`)}
              </p>
            </>
          ) : (
            <>
              {quote ? (
                <>
                  <p className="text-[#d0d5dd]">{held ? t("Your saved quote", "Tu estimación guardada") : t("Your estimate", "Tu estimación")}: {device}</p>
                  <p className="my-1 text-[42px] font-extrabold leading-tight tracking-tighter xl:text-5xl">{range(quote)}</p>
                  {held && <p className="font-semibold">{t(`Good through ${goodThrough(held.expires_at, false)}.`, `Vale hasta el ${goodThrough(held.expires_at, true)} inclusive.`)}</p>}
                  <p className="text-[#d0d5dd]">{t("Final price is confirmed after we inspect it together. No obligation.", "El precio final se confirma al revisarlo juntos. Sin compromiso.")}</p>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-bold">{t("Price decided in person", "El precio se decide en persona")}</h2>
                  <p className="mt-1.5 text-[#d0d5dd]">{t("We’ll take a look at it with you and agree on a price together. No obligation.", "Lo revisamos contigo y acordamos el precio juntos. Sin compromiso.")}</p>
                </>
              )}
              <blockquote className="mt-4 whitespace-pre-line rounded-2xl rounded-br bg-white px-4 py-3 text-[15px] leading-relaxed text-[#101828] [overflow-wrap:anywhere]">{text}</blockquote>
              <a href={smsLink(text)} data-activity={summary} className="btn mt-3 min-h-[52px] w-full text-base">
                <MessageSquareText size={19} aria-hidden />
                {quote ? t("Text this quote", "Enviar por mensaje") : t("Text for a review", "Pedir revisión por mensaje")}
              </a>
              <button type="button" className="btn-ghost mt-2.5 min-h-[48px] w-full text-base"
                onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); } }}>
                {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
                {copied ? t("Copied", "Copiado") : t("Copy message", "Copiar mensaje")}
              </button>
              <p className="mt-3 text-[#d0d5dd]">{t("Or text", "O escribe al")} (512) 593-7387</p>
              {quote && !held && <SaveQuote key={choice!.id + JSON.stringify(a)} device={choice!.id} answers={a} />}
            </>
          )}
        </div>
        {complete && (
          <details className="mt-4 rounded-2xl border border-[#d0d5dd] p-4">
            <summary className="min-h-8 cursor-pointer font-semibold">{t("Want us to contact you? Send it with photos", "¿Prefieres que te contactemos? Envíalo con fotos")}</summary>
            <SellForm trade={request} />
          </details>
        )}
      </div>
    </div>
  );
}
