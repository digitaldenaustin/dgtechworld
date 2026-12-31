"use client";
import { BatteryMedium, Check, HardDrive, MapPin, PackageCheck, ShieldCheck, Signal } from "lucide-react";
import { toSpanish } from "@/lib/itemWords";
import type { Product } from "@/lib/types";
import { useLang } from "./Language";
import { ShareButton } from "./ShareButton";

const BOILER = /^(?:cash only|austin-area pickup.*|inspect and test before paying\.?)$/i;
/** Everything about one item, in the reader's language. */
export function ItemHead({ product }: { product: Product }) {
  const { lang, t, cat } = useLang();
  const es = lang === "es", say = (s: string) => (es ? toSpanish(s) ?? s : s);
  return (<>
    <div className="flex flex-wrap items-center gap-2">
      <span className={`chip ${product.status === "pending" ? "chip-warning" : "chip-success"}`}>{product.status === "pending" ? t("salePending") : t("available")}</span>
      <span className="chip">{say(product.condition)}</span>
      <span className="muted text-[16px]">{cat(product.category)}</span>
    </div>
  </>);
}
export function ItemFacts({ product }: { product: Product }) {
  const { lang, t } = useLang();
  const es = lang === "es", L = (en: string, sp: string) => (es ? sp : en), say = (s: string) => (es ? toSpanish(s) ?? s : s);
  const included = product.included.length ? product.included.map(say).join(", ") : product.accessories ? say(product.accessories) : "";
  const facts = [
    { k: t("condition"), v: say(product.condition), Icon: Check },
    { k: t("battery"), v: product.batteryHealth, Icon: BatteryMedium },
    { k: t("storage"), v: product.storage, Icon: HardDrive },
    { k: t("carrier"), v: product.carrierLock && say(product.carrierLock), Icon: Signal },
    { k: t("included"), v: included, Icon: PackageCheck },
    ...Object.entries(product.specs ?? {}).filter(([k]) => !/^(included|condition|storage|battery)$/i.test(k)).map(([k, v]) => ({ k: say(k), v: say(String(v)), Icon: Check })),
  ].filter((f) => f.v);
  const lines = [product.summary, product.defects ?? ""].filter(Boolean);
  const original = es && lines.some((x) => !toSpanish(x));
  // Points already covered above are not repeated.
  const seen = (facts.map((f) => f.v).join(" ") + " " + lines.join(" ")).toLowerCase();
  const points = [...product.highlights, ...product.notes].filter((x) => !BOILER.test(x.trim()) && !seen.includes(x.toLowerCase()) && !seen.includes(say(x).toLowerCase()));
  return (<>
    {product.summary && <p className="mt-6 text-[18px] leading-8">{say(product.summary)}</p>}
    {product.defects && <p className="mt-4 rounded-2xl bg-[var(--warning-soft)] p-4 text-[17px] leading-7 text-[var(--warning)]"><b>{t("pleaseNote")}:</b> {say(product.defects)}</p>}
    {original && <p className="muted mt-2 text-[16px]">La descripción está en inglés. Escríbenos y te la explicamos en español.</p>}
    <dl className="mt-5 grid text-[17px]">
      {facts.map(({ k, v, Icon }) => (
        <div key={k} className="flex items-start gap-3 border-b border-[var(--line)] py-3">
          <Icon size={21} className="mt-0.5 shrink-0 text-[var(--brand)]" aria-hidden />
          <dt className="muted min-w-[104px]">{k}</dt><dd className="ml-auto text-right font-semibold">{v}</dd>
        </div>))}
    </dl>
    {points.length > 0 && <ul className="mt-4 grid gap-2.5 text-[17px]">{points.map((x) => <li key={x} className="flex gap-2.5"><Check size={21} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden />{say(x)}</li>)}</ul>}
    <ul className="mt-5 grid gap-2.5 text-[17px]">
      <li className="flex gap-2.5"><ShieldCheck size={21} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden />{L("Test it before you pay. Cash in person, firm price.", "Pruébalo antes de pagar. Efectivo en persona, precio fijo.")}</li>
      <li className="flex gap-2.5"><MapPin size={21} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden />{L("Meet in the Austin area, up to 60 miles.", "Nos vemos en el área de Austin, hasta 60 millas.")}</li>
    </ul>
    <div className="mt-5"><ShareButton path={`/products/${product.slug}`} title={product.title} /></div>
  </>);
}
