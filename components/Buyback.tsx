"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { buying, db, dollars, kinds, type Model } from "@/lib/buyback";
import { useLang } from "./Language";

function useBook() {
  const [models, set] = useState<Model[]>([]);
  useEffect(() => {
    let active = true;
    buying()
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return models;
}
export function BuyingNow() {
  const list = useBook();
  const es = useLang().lang === "es";
  return (
    <section className="card p-5 grid gap-3">
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <h2 className="text-xl font-bold">
          {es ? "Vende tu equipo por efectivo" : "Sell your tech for cash"}
        </h2>
        <Link className="btn" href="/sell">
          {es ? "Solicitar oferta" : "Get a cash offer"} →
        </Link>
      </div>
      <p className="muted text-sm">
        {list.length
          ? es
            ? "Buscamos estos modelos"
            : "Currently buying"
          : es
            ? "Solicita una evaluación local. Pago tras inspección."
            : "Request a local evaluation. Cash after inspection."}
      </p>
      <div className="flex flex-wrap gap-2">
        {list.slice(0, 8).map((m) => (
          <Link key={m.id} className="chip" href={"/sell?device=" + m.id}>
            {m.model} {m.variant}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-sm underline">
        {["iphone", "macbook", "ps5", "samsung", "gaming-laptop"].map(
          (s, i) => (
            <Link key={s} href={"/sell/" + s + "-austin"}>
              {["iPhone", "MacBook", "PS5", "Samsung", "Gaming laptops"][i]}
            </Link>
          ),
        )}
      </div>
    </section>
  );
}
export function Estimate() {
  const es = useLang().lang === "es";
  const list = useBook();
  const [id, choose] = useState(""),
    [grade, setGrade] = useState(""),
    [battery, setBattery] = useState(""),
    [parts, setParts] = useState(""),
    [checked, check] = useState(""),
    [damage, describe] = useState("");
  const [price, show] = useState<{
    key: string;
    low: number;
    high: number;
  } | null>(null);
  const [failed, fail] = useState("");
  const [ref, tag] = useState("");
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    choose(p.get("device") || "");
    const code = p.get("ref") || "";
    if (/^[a-z0-9_-]{1,32}$/i.test(code)) tag(code);
  }, []);
  const m = list.find((x) => x.id === id);
  const key = JSON.stringify([id, grade, battery, parts, checked, damage]);
  const eligible =
    !!m &&
    !!grade &&
    grade !== "Defective / parts" &&
    checked === "yes" &&
    ["yes", "no"].includes(parts) &&
    (m.kind !== "Phone" || battery === "yes" || battery === "no") &&
    !damage.trim();
  useEffect(() => {
    if (!eligible) return;
    let current = true;
    show(null);
    fail("");
    const run = async () => {
      const r = await db()?.rpc("cash_range", {
        rule_id: id,
        grade,
        weak: battery === "yes",
        incomplete: parts === "yes",
      });
      if (current) {
        if (r?.data?.[0]) show({ ...r.data[0], key });
        else fail(key);
      }
    };
    run().catch(() => {
      if (current) fail(key);
    });
    return () => {
      current = false;
    };
  }, [key, eligible, id, grade, battery, parts]);
  const yesNo = (label: string, v: string, set: (v: string) => void) => (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <select
        className="input"
        required
        value={v}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{es ? "Elige" : "Choose"}</option>
        <option value="yes">{es ? "Sí" : "Yes"}</option>
        <option value="no">No</option>
        <option value="unknown">{es ? "No sé" : "Unsure"}</option>
      </select>
    </label>
  );
  return (
    <>
      <input type="hidden" name="referral_tag" value={ref} />
      {list.length > 0 && (
        <label className="grid gap-1 font-bold">
          {es ? "Elige tu modelo" : "Check your model"}
          <select
            className="input w-full min-w-0"
            value={m?.id ?? ""}
            onChange={(e) => {
              choose(e.target.value);
              setGrade("");
              setParts("");
              setBattery("");
              check("");
              describe("");
            }}
          >
            <option value="">
              {es
                ? "Otro modelo / revisión manual"
                : "Other model / manual evaluation"}
            </option>
            {list.map((x) => (
              <option value={x.id} key={x.id}>
                {x.model} {x.variant}
              </option>
            ))}
          </select>
        </label>
      )}
      {m ? (
        <>
          <input type="hidden" name="model" value={m.model} />
          <input type="hidden" name="storage" value={m.variant} />
          <input type="hidden" name="device_type" value={m.kind} />
          <input
            type="hidden"
            name="carrier"
            value={m.kind === "Phone" && checked === "yes" ? "Unlocked" : ""}
          />
          {yesNo(
            es
              ? "¿Funciona bien, sin bloqueos ni deudas y es tuyo?"
              : "Fully working, owned outright and unlocked?",
            checked,
            check,
          )}
          {m.kind === "Phone" &&
            yesNo(
              es ? "¿Batería inferior al 85%?" : "Battery health below 85%?",
              battery,
              setBattery,
            )}
          {yesNo(
            es ? "¿Faltan accesorios?" : "Missing accessories?",
            parts,
            setParts,
          )}
          <input
            type="hidden"
            name="assessment"
            value={
              "Working/owned/unlocked " +
              checked +
              " · Low battery " +
              (battery || "n/a") +
              " · Missing accessories " +
              parts
            }
          />
        </>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["device_type", "Device type", "Tipo"],
            ["model", "Exact model", "Modelo exacto"],
            ["brand", "Brand", "Marca"],
            ["storage", "Storage / specs", "Capacidad"],
            ["carrier", "Carrier / unlocked?", "Operador"],
          ].map(([n, en, sp]) => (
            <label className="grid gap-1" key={n}>
              {es ? sp : en}
              {n === "device_type" ? (
                <select name={n} className="input">
                  {kinds.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              ) : (
                <input
                  className="input"
                  name={n}
                  maxLength={95}
                  required={n === "model"}
                />
              )}
            </label>
          ))}
        </div>
      )}
      <label className="grid gap-1">
        {es ? "Estado" : "Condition"}
        <select
          className="input"
          name="condition"
          required
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="">{es ? "Elige" : "Choose condition"}</option>
          {["Excellent", "Good", "Fair", "Defective / parts"].map((g, i) => (
            <option value={g} key={g}>
              {es ? ["Excelente", "Bueno", "Regular", "Defectuoso"][i] : g}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1">
        {es ? "Daños o reparaciones" : "Damage, defects or repairs"}
        <textarea
          name="defects"
          className="input"
          rows={2}
          maxLength={500}
          value={damage}
          onChange={(e) => describe(e.target.value)}
        />
      </label>
      {eligible && price?.key === key ? (
        <div role="status" className="rounded-2xl bg-blue-950 text-white p-5">
          <input type="hidden" name="buyback_id" value={id} />
          <input type="hidden" name="weak" value={String(battery === "yes")} />
          <input type="hidden" name="missing" value={String(parts === "yes")} />
          <p>{es ? "Estimación en efectivo" : "Estimated cash range"}</p>
          <p className="text-3xl font-bold my-2">
            {dollars(price.low)} – {dollars(price.high)}
          </p>
          <p className="text-sm">
            {es
              ? "Oferta final tras verificar propiedad y estado."
              : "Final offer depends on ownership and in-person inspection."}
          </p>
        </div>
      ) : (
        <p
          role="status"
          className="text-sm rounded-xl p-3 bg-[var(--brand-soft)]"
        >
          {eligible && failed !== key
            ? es
              ? "Calculando…"
              : "Checking estimate…"
            : es
              ? "Envía los detalles para una evaluación manual."
              : "Send the details for a manual review. No guaranteed offer."}
        </p>
      )}
      <label>
        {es ? "Precio deseado (opcional)" : "Asking price (optional)"}
        <input
          name="asking_price"
          type="number"
          min="0"
          max="100000"
          step="0.01"
          className="input w-full"
        />
      </label>
    </>
  );
}
