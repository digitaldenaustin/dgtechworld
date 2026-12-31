"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Copy, MessageSquareText } from "lucide-react";
import { db, dollars } from "@/lib/buyback";
import { smsLink } from "@/lib/brand";
import { logActivity } from "@/lib/activity";
import { empty, mayQuote, type Answers, type Option, type Request } from "@/lib/trade";
import { newestFirst, usePrices } from "@/lib/usePrices";
import { useLang } from "./Language";
import { SaveQuote, goodThrough } from "./SaveQuote";
import { SellForm } from "./SellForm";

/* The one quote form: one question on screen at a time. Ranges come only from admin pricing. Any crack, issue,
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
type Step = "type" | "model" | "size" | YesNo | "grade";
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

/** `initial` skips the first question on pages about one kind of device. */
export function InstantQuote({ initial }: { initial?: TypeKey }) {
  const { lang } = useLang();
  const es = lang === "es";
  const t = (en: string, sp: string) => (es ? sp : en);
  const [now] = useState(() => Date.now());
  const { prices, status: priced } = usePrices();
  const [list, setList] = useState<Option[]>([]);
  const [listed, setStatus] = useState<"loading" | "ready" | "offline">("loading");
  // Wait for prices too, so a priced phone never flashes "decided in person".
  const status = listed === "ready" && priced === "loading" ? "loading" : listed;
  const [type, setType] = useState<TypeKey>(initial ?? "iPhone");
  const [picked, setPicked] = useState(!!initial);
  const [named, setNamed] = useState(false); // the typed model was confirmed
  const [find, setFind] = useState("");
  const [back, setBack] = useState<Step | null>(null); // a step the seller went back to
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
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
          setPicked(true);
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
            setPicked(true);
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

  const steps: { id: Step; ok: boolean }[] = [
    { id: "type", ok: picked },
    { id: "model", ok: typed ? named && !!name : !!choice },
    ...(sizes.length ? [{ id: "size" as const, ok: !!a.size }] : []),
    ...questions.map((q) => ({ id: q.key, ok: !!a[q.key] })),
    { id: "grade", ok: !!a.grade },
  ];
  const open = steps.find((x) => !x.ok)?.id;
  const step = back && steps.some((x) => x.id === back) ? back : open;
  const at = step ? steps.findIndex((x) => x.id === step) : steps.length;
  const complete = !step;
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

  // Move the reader to the new question, but never on first load.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    const top = document.getElementById("instant-quote")?.getBoundingClientRect().top ?? 0;
    if (top < 60 || top > 180) document.getElementById("instant-quote")?.scrollIntoView({ block: "start" });
  }, [step]);
  const go = (to: Step | null) => {
    moved.current = true;
    setBack(to);
    setCopied(false);
  };
  const reset = () => {
    setAnswers(empty());
    setModelId("");
    setOther("");
    setNamed(false);
    setFind("");
  };
  const set = (p: Partial<Answers>) => {
    setAnswers((prev) => ({ ...prev, ...p }));
    go(null);
  };
  const word = (v: string) => (v === "yes" ? t("Yes", "Sí") : v === "no" ? "No" : v === "unsure" ? t("Not sure", "No sé") : v);
  const option = (on: boolean) =>
    `flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3 text-left text-[19px] font-semibold leading-snug transition ${on ? "border-[#1d4ed8] bg-[#eff4ff] text-[#1d4ed8]" : "border-[#d0d5dd] bg-white text-[#101828] hover:border-[#1d4ed8]"}`;
  const pick = (key: string, on: boolean, act: () => void, label: React.ReactNode, note?: string) => (
    <button key={key} type="button" aria-pressed={on} onClick={act} className={option(on)}>
      <span className="min-w-0"><span className="block">{label}</span>{note && <span className="mt-0.5 block text-[17px] font-normal text-[#475467]">{note}</span>}</span>
      {on ? <Check size={22} className="shrink-0" aria-hidden /> : <ChevronRight size={22} className="shrink-0 text-[#98a2b3]" aria-hidden />}
    </button>
  );
  const yesNo = QUESTIONS.find((q) => q.key === step);
  const title: Record<Exclude<Step, YesNo>, string> = {
    type: t("What are you selling?", "¿Qué quieres vender?"),
    model: typed ? t("What model is it?", "¿Qué modelo es?") : t("Which model is it?", "¿Qué modelo es?"),
    size: t("How much storage does it have?", "¿Cuánto almacenamiento tiene?"),
    grade: t("What condition is it in?", "¿En qué estado está?"),
  };
  const hint: Partial<Record<Step, string>> = {
    model: type === "iPhone" && !typed ? t("Not sure? On your iPhone, open Settings, General, then About.", "¿No sabes? En tu iPhone abre Ajustes, General y luego Información.") : undefined,
    size: isPhone ? t("You can find it in Settings. If you don’t know, choose Not sure.", "Lo ves en Ajustes. Si no sabes, elige No sé.") : undefined,
    unlocked: t("Unlocked means it works with any phone company.", "Liberado quiere decir que funciona con cualquier compañía."),
    owned: t("Nothing left to pay, and you can sign out of your account.", "No debes nada y puedes cerrar tu cuenta."),
  };
  const shown = models.filter((m) => m.model.toLowerCase().replace(/\s+/g, "").includes(find.toLowerCase().replace(/\s+/g, "")));
  const review: { id: Step; label: string; value: string }[] = complete ? [
    { id: "model", label: t("Device", "Equipo"), value: name },
    ...(sizes.length ? [{ id: "size" as const, label: t("Storage", "Almacenamiento"), value: word(a.size) }] : []),
    ...questions.map((q) => ({ id: q.key as Step, label: es ? q.esShort : q.enShort, value: word(a[q.key]) })),
    { id: "grade", label: t("Condition", "Estado"), value: grade ? (es ? grade.es : grade.en) : "" },
  ] : [];
  const request: Request = {
    id: typed ? null : (choice?.id ?? null),
    category: info.category, kind: typed ? info.kind : (choice?.kind ?? info.kind), model: name.slice(0, 95), answers: a, quote,
    spec: [meet && "Meet: " + (meet === "text" ? "decide by text" : meet), held && `Saved quote ${range(held)}, good through ${goodThrough(held.expires_at, false)}`].filter(Boolean).join(" · "), referral: ref,
  };

  return (
    <div id="instant-quote" className="mt-6 scroll-mt-32 text-[18px]">
      {ended && <p role="status" className="mb-5 max-w-2xl rounded-xl bg-[#eff4ff] p-4 font-semibold">{t("That saved quote has ended. Here are today’s prices.", "Esa estimación guardada ya terminó. Estos son los precios de hoy.")}</p>}
      {step ? (
        <div className="max-w-2xl rounded-3xl border border-[#d0d5dd] bg-white p-5 sm:p-8">
          <div className="flex min-h-11 items-center justify-between gap-3">
            {at > 0 ? (
              <button type="button" onClick={() => go(steps[at - 1].id)} className="-ml-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-2 font-semibold text-[#1d4ed8]">
                <ArrowLeft size={20} aria-hidden /> {t("Back", "Atrás")}
              </button>
            ) : <span />}
            <span className="text-[17px] text-[#475467]">{t(`Question ${at + 1} of ${steps.length}`, `Pregunta ${at + 1} de ${steps.length}`)}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e8eaee]" aria-hidden>
            <div className="h-full rounded-full bg-[#1d4ed8] transition-[width]" style={{ width: `${((at + 0.5) / steps.length) * 100}%` }} />
          </div>
          {at > 1 && !issue && price && (
            <p className="mt-4 rounded-xl bg-[#ecfdf3] px-4 py-3 text-[17px] text-[#054f31]">{choice!.model}: <strong>{range(price)}</strong> {t("in good shape", "en buen estado")}</p>
          )}
          {at > 1 && issue && (
            <p className="mt-4 rounded-xl bg-[#f1f2f4] px-4 py-3 text-[17px] text-[#344054]">{t("No problem. We’ll agree on a price together when we meet.", "No hay problema. Acordamos el precio juntos al vernos.")}</p>
          )}
          <h2 ref={heading} tabIndex={-1} className="mt-5 text-[26px] font-bold leading-tight tracking-tight outline-none sm:text-[30px]">
            {yesNo ? (es ? yesNo.es : yesNo.en) : title[step as Exclude<Step, YesNo>]}
          </h2>
          {hint[step] && <p className="mt-2 text-[17px] text-[#475467]">{hint[step]}</p>}
          <div className="mt-5 grid gap-3">
            {step === "type" && TYPES.map((x) => pick(x.key, picked && type === x.key,
              () => { if (type !== x.key || !picked) reset(); setType(x.key); setPicked(true); go(null); },
              x.key === "Other" ? t("Something else", "Otra cosa") : x.key))}
            {step === "model" && !typed && (status === "loading"
              ? <p role="status" className="py-4 text-[#475467]">{t("Loading models…", "Cargando modelos…")}</p>
              : <>
                {models.length > 12 && (
                  <input type="search" className="input !min-h-[54px] !text-[18px]" value={find} onChange={(e) => setFind(e.target.value)}
                    aria-label={t("Find your model", "Busca tu modelo")} placeholder={t("Find your model, like 15 Pro", "Busca tu modelo, como 15 Pro")} />
                )}
                {shown.map((m) => {
                  const p = prices.find((x) => x.id === m.id);
                  return pick(m.id, modelId === m.id, () => { if (modelId !== m.id) setAnswers((v) => ({ ...v, size: "" })); setModelId(m.id); go(null); }, m.model, p ? range(p) : undefined);
                })}
                {pick(OTHER, false, () => { setModelId(OTHER); setAnswers((v) => ({ ...v, size: "" })); setNamed(false); go("model"); }, t("My model isn’t here", "Mi modelo no está aquí"))}
              </>)}
            {step === "model" && typed && (
              <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (name) { setNamed(true); go(null); } }}>
                <input className="input !min-h-[60px] !text-[19px]" name="other-model" value={other} maxLength={80} autoComplete="off" aria-label={title.model}
                  placeholder={t("Brand and model", "Marca y modelo")} onChange={(e) => { setOther(e.target.value); setNamed(false); }} />
                <button className="btn min-h-[60px] w-full !text-[19px]" disabled={!name}>{t("Next", "Siguiente")}</button>
                {modelId === OTHER && models.length > 0 && (
                  <button type="button" className="min-h-11 cursor-pointer font-semibold text-[#1d4ed8]" onClick={() => { setModelId(""); setOther(""); go("model"); }}>{t("Show the list again", "Ver la lista otra vez")}</button>
                )}
              </form>
            )}
            {step === "size" && [...sizes, "unsure"].map((v) => pick(v, a.size === v, () => set({ size: v }), word(v)))}
            {yesNo && ["yes", "no", "unsure"].map((v) => pick(v, a[yesNo.key] === v, () => set({ [yesNo.key]: v }), word(v)))}
            {step === "grade" && GRADES.map((g) => pick(g.key, a.grade === g.key, () => set({ grade: g.key }), es ? g.es : g.en, es ? g.esDef : g.enDef))}
          </div>
        </div>
      ) : (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)] lg:gap-10">
        <div className="min-w-0">
        <div aria-live="polite" data-testid="quote" className="rounded-3xl bg-[#101828] p-5 text-white sm:p-7">
          <h2 ref={heading} tabIndex={-1} className="sr-only">{t("Your result", "Tu resultado")}</h2>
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
          <blockquote className="mt-4 whitespace-pre-line rounded-2xl rounded-br bg-white px-4 py-3 text-[17px] leading-relaxed text-[#101828] [overflow-wrap:anywhere]">{text}</blockquote>
          <a href={smsLink(text)} data-activity={summary} className="btn mt-3 min-h-[60px] w-full !text-[19px]">
            <MessageSquareText size={19} aria-hidden />
            {quote ? t("Text this quote", "Enviar por mensaje") : t("Text for a review", "Pedir revisión por mensaje")}
          </a>
          <button type="button" className="btn-ghost mt-2.5 min-h-[54px] w-full !text-[18px]"
            onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); } }}>
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
            {copied ? t("Copied", "Copiado") : t("Copy message", "Copiar mensaje")}
          </button>
          <p className="mt-3 text-[#d0d5dd]">{t("Or text", "O escribe al")} (512) 593-7387</p>
          {quote && !held && <SaveQuote key={choice!.id + JSON.stringify(a)} device={choice!.id} answers={a} />}
        </div>
        <details className="mt-4 rounded-2xl border border-[#d0d5dd] p-4">
          <summary className="min-h-8 cursor-pointer font-semibold">{t("Want us to contact you? Send it with photos", "¿Prefieres que te contactemos? Envíalo con fotos")}</summary>
          <SellForm trade={request} />
        </details>
        </div>
        <div className="min-w-0 rounded-3xl border border-[#d0d5dd] p-5 sm:p-6">
          <h2 className="text-[22px] font-bold">{t("Your answers", "Tus respuestas")}</h2>
          <dl className="mt-2">
            {review.map((x) => (
              <div key={x.id} className="flex min-h-[52px] items-center justify-between gap-3 border-b border-[#e8eaee] py-1.5">
                <div className="min-w-0"><dt className="text-[16px] text-[#475467]">{x.label}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{x.value}</dd></div>
                <button type="button" onClick={() => go(x.id)} aria-label={`${t("Change", "Cambiar")}: ${x.label}`} className="min-h-11 shrink-0 cursor-pointer px-2 font-semibold text-[#1d4ed8]">{t("Change", "Cambiar")}</button>
              </div>
            ))}
          </dl>
          <label className="mt-5 block">
            <span className="mb-2 block text-[17px] font-semibold">{t("Where would you like to meet? (optional)", "¿Dónde prefieres vernos? (opcional)")}</span>
            <select className="input !min-h-[54px] !text-[18px]" name="meet" value={meet} onChange={(e) => { setMeet(e.target.value); setCopied(false); }}>
              <option value="">{t("No preference", "Sin preferencia")}</option>
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {t("Police exchange zone: ", "Zona de la policía: ")}{z}{z === "Sunset Valley" ? t(" (south Austin)", " (sur de Austin)") : ""}
                </option>
              ))}
              <option value="text">{t("Another place, decide by text", "Otro lugar, lo acordamos por mensaje")}</option>
            </select>
          </label>
          <button type="button" className="mt-4 min-h-11 cursor-pointer font-semibold text-[#1d4ed8]" onClick={() => { reset(); setPicked(false); setMeet(""); go(null); }}>{t("Start over", "Empezar de nuevo")}</button>
        </div>
      </div>
      )}
    </div>
  );
}
