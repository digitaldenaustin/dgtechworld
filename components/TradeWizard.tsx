"use client";
import { useEffect, useRef, useState } from "react";
import {
  Smartphone,
  Tablet,
  Laptop,
  Gamepad2,
  Joystick,
  Headset,
  Glasses,
  Watch,
  Camera,
  Video,
  Plane,
  Headphones,
  BatteryCharging,
  ChevronRight,
  Search,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import {
  categories,
  spanish,
  mayQuote,
  empty,
  match,
  type Option,
  type Answers,
  type Request,
} from "@/lib/trade";
import { db, dollars } from "@/lib/buyback";
import { SellForm } from "./SellForm";
import { useLang } from "./Language";
const icons = [
  Smartphone,
  Smartphone,
  Smartphone,
  Laptop,
  Tablet,
  Laptop,
  Gamepad2,
  Joystick,
  Headset,
  Glasses,
  Watch,
  Camera,
  Video,
  Plane,
  Headphones,
  BatteryCharging,
];
const land: Record<string, number> = {
  "iphone-austin": 0,
  "samsung-austin": 1,
  "macbook-austin": 3,
  "ps5-austin": 6,
  "gaming-laptop-austin": 5,
};
export function TradeWizard({ market = "" }: { market?: string }) {
  const es = useLang().lang === "es",
    t = (en: string, sp: string) => (es ? sp : en);
  const [list, set] = useState<Option[]>([]),
    [status, mark] = useState("loading"),
    [q, query] = useState(""),
    [cat, filter] = useState(land[market] ?? -1);
  const [choice, pick] = useState<Option>(),
    [other, custom] = useState(false),
    [model, name] = useState(""),
    [spec, info] = useState(""),
    [a, answer] = useState(empty);
  const [busy, wait] = useState(false),
    [result, show] = useState<Request>(),
    [contact, next] = useState(false);
  const modal = useRef<HTMLDialogElement>(null),
    start = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const r = await db()?.rpc("trade_options");
        if (!live) return;
        if (!r?.data?.length) throw Error();
        set(r.data);
        mark("ready");
      } catch {
        if (live) mark("offline");
      }
    }
    load();
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (result && !contact) modal.current?.showModal();
  }, [result, contact]);
  function top() {
    requestAnimationFrame(() =>
      start.current?.scrollIntoView({ block: "start" }),
    );
  }
  function select(o?: Option) {
    pick(o);
    custom(!o);
    name(o?.model || "");
    answer(empty());
    info("");
    top();
  }
  const within = list.filter((x) => cat < 0 || x.category === categories[cat]);
  const found = within.filter((x) => match(x.model + " " + x.category, q));
  const category = choice?.category || categories[cat] || "Other",
    kind = choice?.kind || (cat >= 0 ? within[0]?.kind : undefined) || "Other";
  const isPhone = kind === "Phone",
    sizes = choice?.sizes || [];
  const yn = ["yes", "no", "unsure"],
    ynLabel = es ? ["Sí", "No", "No sé"] : ["Yes", "No", "Unsure"];
  function ask(
    key: keyof Answers,
    label: string,
    values = yn,
    labels = ynLabel,
  ) {
    return (
      <fieldset className="min-w-0">
        <legend className="font-semibold mb-2">{label}</legend>
        <div className="flex flex-wrap gap-2">
          {values.map((x, i) => (
            <label key={x} className="flex-1 cursor-pointer">
              <input
                type="radio"
                name={key}
                value={x}
                className="sr-only peer"
                required
                checked={a[key] === x}
                onChange={() => answer({ ...a, [key]: x })}
              />
              <span className="block rounded-xl border border-slate-200 px-3 py-3 text-center text-sm font-semibold peer-checked:bg-blue-50 peer-checked:text-blue-800 peer-checked:border-blue-600 peer-focus-visible:ring-2">
                {labels[i]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !model.trim() || a.owned === "no") return;
    wait(true);
    let quote = null;
    try {
      if (choice && mayQuote(choice, a)) {
        const r = await db()?.rpc("trade_estimate", {
          device: choice.id,
          answers: a,
        });
        quote = r?.data?.[0] ?? null;
      }
    } catch {
      /* No verified range means a manual review. */
    }
    const ref = new URLSearchParams(location.search).get("ref") || "";
    show({
      id: choice?.id ?? null,
      category,
      kind,
      model: model.trim(),
      answers: a,
      spec,
      quote,
      referral: /^[\w-]{1,32}$/.test(ref) ? ref : "",
    });
    wait(false);
  }
  const editing = !!choice || other;
  return (
    <div className="mt-7 scroll-mt-28" ref={start}>
      <div className="flex gap-2 mb-4">
        {[
          t("Device", "Equipo"),
          t("Condition", "Estado"),
          t("Contact", "Contacto"),
        ].map((x, i) => (
          <span
            key={x}
            className={
              "flex-1 text-sm py-2 font-semibold border-t-4 " +
              (i <= (contact ? 2 : editing ? 1 : 0)
                ? "border-blue-600 text-blue-700"
                : "border-slate-200 text-slate-500")
            }
          >
            {i + 1}. {x}
          </span>
        ))}
      </div>
      {contact && result ? (
        <>
          <button
            className="underline"
            onClick={() => {
              show(undefined);
              next(false);
              top();
            }}
          >
            {t("Edit answers", "Editar respuestas")}
          </button>
          <h2 className="text-xl font-bold mt-3 break-words">
            {result.model} · {result.answers.size} {result.answers.grade}
          </h2>
          <SellForm trade={result} />
        </>
      ) : editing ? (
        <form onSubmit={check} className="card p-4 sm:p-7">
          <fieldset disabled={busy} className="grid gap-6 min-w-0">
            <button
              type="button"
              className="inline-flex gap-2 text-blue-700"
              onClick={() => {
                pick(undefined);
                custom(false);
                top();
              }}
            >
              <ArrowLeft size={20} />
              {t("Change device", "Cambiar equipo")}
            </button>
            {other ? (
              <label>
                {t("What are you selling?", "¿Qué vendes?")}
                <input
                  className="input"
                  required
                  minLength={2}
                  maxLength={95}
                  pattern=".*\S.*"
                  placeholder={t("Brand & model", "Marca y modelo")}
                  value={model}
                  onChange={(e) => name(e.target.value)}
                />
              </label>
            ) : (
              <h2 className="font-bold text-2xl">{model}</h2>
            )}
            {ask(
              "owned",
              t(
                "Is it yours, fully paid off and free of account or company locks?",
                "¿Es tuyo, pagado y sin bloqueos de cuenta o empresa?",
              ),
            )}
            {a.owned === "no" ? (
              <p role="alert">
                {t(
                  "We cannot accept this device. Resolve ownership, financing and locks first.",
                  "No podemos aceptarlo. Resuelve la propiedad, financiación y bloqueos primero.",
                )}
              </p>
            ) : (
              <>
                {sizes.length > 0 &&
                  ask(
                    "size",
                    t("Storage", "Almacenamiento"),
                    [...sizes, "unsure"],
                    [...sizes, ynLabel[2]],
                  )}
                <label>
                  {t(
                    "Version & details (optional)",
                    "Versión y detalles (opcional)",
                  )}
                  <input
                    className="input"
                    maxLength={140}
                    value={spec}
                    onChange={(e) => info(e.target.value)}
                    placeholder={
                      es
                        ? "Capacidad, batería, accesorios…"
                        : isPhone
                          ? "Storage, carrier, battery health"
                          : kind === "Laptop"
                            ? "Chip, GPU, RAM, storage"
                            : kind === "Camera"
                              ? "Lens, shutter count, batteries"
                              : "Version, capacity, accessories"
                    }
                  />
                </label>
                {ask(
                  "grade",
                  t("Cosmetic condition", "Estado estético"),
                  ["Premium", "Excellent", "Good", "Fair", "Unsure"],
                  es
                    ? ["Como nuevo", "Excelente", "Bueno", "Regular", "No sé"]
                    : ["Like New", "Excellent", "Good", "Fair", "Unsure"],
                )}
                {ask("working", t("Does everything work?", "¿Funciona todo?"))}
                {isPhone && (
                  <>
                    {ask(
                      "back",
                      t(
                        "Is the back glass cracked or broken?",
                        "¿Está roto el cristal trasero?",
                      ),
                    )}
                    {ask(
                      "unlocked",
                      t(
                        "Unlocked for all carriers?",
                        "¿Libre para todas las compañías?",
                      ),
                    )}
                  </>
                )}
                {ask(
                  "damage",
                  t(
                    "Any other damage, liquid exposure or missing parts?",
                    "¿Otros daños, líquido o piezas faltantes?",
                  ),
                )}
                <p className="muted text-sm">
                  {t(
                    "Estimate only: the final price may change after in-person inspection depending on condition, battery, function, repair history and ownership. Cash after inspection. No obligation.",
                    "Solo estimación: el precio final puede cambiar tras la inspección en persona según estado, batería, funcionamiento, reparaciones y propiedad. Efectivo tras inspección. Sin compromiso.",
                  )}
                </p>
                <button className="btn" disabled={busy}>
                  {busy
                    ? "…"
                    : t("Check cash estimate", "Consultar estimación")}
                </button>
              </>
            )}
          </fieldset>
        </form>
      ) : (
        <div className="grid gap-4">
          <label className="relative block">
            <Search
              className="absolute top-3.5 left-3 text-slate-500"
              size={20}
            />
            <input
              className="input !pl-11"
              type="search"
              value={q}
              onChange={(e) => query(e.target.value)}
              placeholder={t("Search by model", "Buscar por modelo")}
            />
          </label>
          {status !== "ready" && (
            <p role="status">
              {status === "loading"
                ? t("Loading models…", "Cargando…")
                : t(
                    "Catalog unavailable. Choose Something else to send details.",
                    "Catálogo no disponible. Selecciona Otro.",
                  )}
            </p>
          )}
          {cat >= 0 && (
            <button
              onClick={() => {
                filter(-1);
                query("");
              }}
              className="text-blue-700 text-left"
            >
              ← {t("All categories", "Categorías")} /{" "}
              {(es ? spanish : categories)[cat]}
            </button>
          )}
          {cat < 0 && !q ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {categories.map((x, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={x}
                    className="card p-4 text-left hover:border-blue-500 flex flex-col gap-3 font-semibold text-sm"
                    onClick={() => {
                      filter(i);
                      top();
                    }}
                  >
                    <Icon className="text-blue-600" />
                    {es ? spanish[i] : x}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="card divide-y divide-slate-100 max-h-96 overflow-auto">
              {found.map((x) => (
                <button
                  key={x.id}
                  className="w-full text-left flex justify-between p-4 hover:bg-blue-50"
                  onClick={() => select(x)}
                >
                  {x.model}
                  <ChevronRight size={18} />
                </button>
              ))}
              {!found.length && (
                <p className="p-4">
                  {t(
                    "No match? Send the model below.",
                    "¿Sin resultados? Envía el modelo.",
                  )}
                </p>
              )}
            </div>
          )}
          <button className="btn-ghost w-full" onClick={() => select()}>
            {cat < 0
              ? t("Something else", "Otro dispositivo")
              : t("Other", "Otro") + " · " + (es ? spanish : categories)[cat]}
          </button>
        </div>
      )}
      <dialog
        className="m-auto p-6 rounded-3xl w-[min(92vw,420px)] backdrop:bg-slate-950/55 text-slate-900"
        ref={modal}
        aria-labelledby="estimate-title"
        onCancel={() => show(undefined)}
      >
        {result && (
          <div className="grid gap-4">
            <ShieldCheck size={32} className="text-blue-700" />
            <p className="font-semibold break-words">{result.model}</p>
            <h2 id="estimate-title" className="font-bold text-2xl">
              {result.quote
                ? t("Estimated cash payout", "Pago estimado")
                : t("Personal review needed", "Revisión personal")}
            </h2>
            {result.quote ? (
              <strong className="text-blue-700 text-3xl">
                {dollars(result.quote.low)} – {dollars(result.quote.high)}
              </strong>
            ) : (
              <p>
                {t(
                  "Send photos and a message. We’ll review your device before discussing a price.",
                  "Envía fotos y un mensaje para revisar tu equipo antes de hablar del precio.",
                )}
              </p>
            )}
            <p className="text-sm">
              {t(
                "Estimate only — not a guaranteed offer. The final price may change after in-person inspection depending on condition, battery health, functionality, repair history and ownership. Cash after inspection, no obligation. Meet only at a staffed public location.",
                "Solo estimación, no es oferta garantizada. El precio final puede cambiar tras la inspección en persona según estado, batería, funcionamiento, reparaciones y propiedad. Efectivo tras inspección, sin compromiso. Solo en un lugar público con personal.",
              )}
            </p>
            <button
              className="btn"
              onClick={() => {
                modal.current?.close();
                next(true);
                top();
              }}
            >
              {t("Add photos & contact", "Fotos y contacto")}
            </button>
            <button
              onClick={() => {
                modal.current?.close();
                show(undefined);
              }}
            >
              {t("Edit answers", "Editar respuestas")}
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
