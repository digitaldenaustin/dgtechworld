"use client";
import { useState } from "react";
import { db } from "@/lib/buyback";
import { currentChannel } from "@/lib/acquisition";
import type { Answers } from "@/lib/trade";
import { useLang } from "./Language";

export const goodThrough = (iso: string, es: boolean) =>
  new Date(Date.parse(iso) - 60000).toLocaleDateString(es ? "es-US" : "en-US", { timeZone: "America/Chicago", month: "long", day: "numeric" });

/** Emails a priced quote to the seller. The database sets the price and the end date. */
export function SaveQuote({ device, answers }: { device: string; answers: Answers }) {
  const es = useLang().lang === "es";
  const t = (en: string, sp: string) => (es ? sp : en);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState({ email: "", until: "" });
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("save_email") || "").trim();
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) {
      setError(t("Please enter a valid email address.", "Escribe un correo válido."));
      return;
    }
    setError("");
    setState("sending");
    const r = await db()?.rpc("save_quote", {
      p_email: email, p_device: device, p_answers: answers, p_remind: f.get("save_remind") === "yes",
      p_lang: es ? "es" : "en", p_source: currentChannel() ?? "direct",
    });
    const row = r?.data?.[0];
    if (!row) {
      setState("idle");
      setError(
        r?.error?.code === "54000"
          ? t("You’ve saved a few quotes already. Text us and we’ll help.", "Ya guardaste varias estimaciones. Escríbenos y te ayudamos.")
          : t("We couldn’t save it. Try again, or text us the quote.", "No pudimos guardarla. Inténtalo de nuevo o envíanos la estimación por mensaje."),
      );
      return;
    }
    setSaved({ email, until: row.expires_at });
    setState("done");
  }
  if (state === "done")
    return (
      <div role="status" className="mt-5 border-t border-[#344054] pt-4">
        <h3 className="font-bold">{t("Your quote is saved", "Tu estimación está guardada")}</h3>
        <p className="mt-1 text-[#d0d5dd] [overflow-wrap:anywhere]">
          {t(`We’re emailing it to ${saved.email}. Good through ${goodThrough(saved.until, es)}.`, `Te la enviamos a ${saved.email}. Vale hasta el ${goodThrough(saved.until, es)} inclusive.`)}
        </p>
      </div>
    );
  return (
    <form onSubmit={submit} noValidate className="mt-5 border-t border-[#344054] pt-4">
      <h3 className="font-bold">{t("Not ready yet? Save this quote", "¿Aún no? Guarda esta estimación")}</h3>
      <p className="mb-3 mt-1 text-[#d0d5dd]">{t("We email it to you. This range stays the same for 3 days.", "Te la enviamos por correo. Este rango no cambia durante 3 días.")}</p>
      <label className="block font-semibold">
        {t("Your email", "Tu correo")}
        <input name="save_email" type="email" autoComplete="email" maxLength={120} className="input mt-1.5 !text-base !text-[#101828]" />
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2.5 text-[#d0d5dd]">
        <input type="checkbox" name="save_remind" value="yes" className="mt-0.5 size-5 shrink-0" />
        {t("Send me one reminder before it ends (optional)", "Envíame un recordatorio antes de que termine (opcional)")}
      </label>
      <button disabled={state === "sending"} className="btn min-h-[48px] w-full text-base">
        {state === "sending" ? t("Sending…", "Enviando…") : t("Email me this quote", "Enviarme la estimación")}
      </button>
      {error && <p role="alert" className="mt-2 font-semibold text-[#fda29b]">{error}</p>}
    </form>
  );
}
