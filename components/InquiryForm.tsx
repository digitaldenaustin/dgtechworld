"use client";
import { sourceLabel } from "@/lib/acquisition";
import { useEffect, useRef, useState } from "react";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { validContact } from "@/lib/contactValidation";
import { RequestReceipt } from "./RequestReceipt";
import { trackConversion } from "@/lib/analytics";
import { useLang } from "@/components/Language";
import { CONTACT, productSms } from "@/lib/brand";
import { pickupDays, pickupLabel, PARTS, partsFor, type Day, type Part } from "@/lib/pickupTimes";
import { MessageSquareText, Phone } from "lucide-react";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One main button on an item: "I want this". Text and call stay one tap away. */
export function ProductActions({ price, title, slug }: { price: string; title: string; slug: string }) {
  const { lang } = useLang();
  const L = (en: string, es: string) => (lang === "es" ? es : en);
  const [reading, setReading] = useState(false); // the form is on screen, so the bar steps aside
  useEffect(() => {
    const el = document.getElementById("inquire");
    if (!el) return;
    const o = new IntersectionObserver(([x]) => setReading(x.isIntersecting), { rootMargin: "0px 0px -35% 0px" });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const go = () => {
    const el = document.getElementById("inquire");
    el?.scrollIntoView({ block: "start" });
    el?.querySelector("input")?.focus({ preventScroll: true });
  };
  return (<>
    <button type="button" onClick={go} className="btn mt-5 min-h-[62px] w-full !text-[20px]">{L("I want this", "Lo quiero")}</button>
    <p className="mt-4 text-[17px]">{L("Have a question?", "¿Tienes una pregunta?")}</p>
    <div className="mt-2 grid grid-cols-2 gap-2.5 [&>a]:min-h-[54px] [&>a]:!text-[18px]">
      <a href={productSms(title, slug, lang)} className="btn-ghost"><MessageSquareText size={20} aria-hidden />{L("Text us", "Escríbenos")}</a>
      <a href={CONTACT.tel} className="btn-ghost"><Phone size={20} aria-hidden />{L("Call us", "Llámanos")}</a>
    </div>
    <div className={`fixed inset-x-0 z-40 ${reading ? "hidden" : "flex"} items-center gap-4 border-t border-[var(--line)] bg-[var(--surface)] px-4 py-2 min-[600px]:hidden`}
      style={{ bottom: "calc(var(--dock) + env(safe-area-inset-bottom))" }}>
      <span className="text-[24px] font-bold">{price}</span>
      <button type="button" onClick={go} className="btn min-h-[54px] flex-1 !text-[19px]">{L("I want this", "Lo quiero")}</button>
    </div>
  </>);
}

/** Name, phone and a good time: saved in pickup_requests (public INSERT only,
 *  status forced "new"). Never shows or promises an exact meeting place. */
export function InquiryForm({ productId, slug, title, price }: { productId: string; slug: string; title: string; price?: string }) {
  const { lang } = useLang();
  const es = lang === "es";
  const L = (en: string, sp: string) => (es ? sp : en);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<{ at: "name" | "contact" | "time" | "send"; text: string } | null>(null);
  const [byEmail, setByEmail] = useState(false);
  const [days, setDays] = useState<Day[]>([]);
  const [day, setDay] = useState("");
  const [part, setPart] = useState<Part | "">("");
  const [refId, setRefId] = useState("");
  const [startedAt] = useState(() => Date.now());
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { setDays(pickupDays(new Date())); }, []); // the visitor's page may be older than the server's day
  const parts = partsFor(days.find((d) => d.id === day));
  const fail = (at: NonNullable<typeof error>["at"], text: string) => {
    setError({ at, text });
    setState("idle");
    const field = at === "name" ? "customer_name" : at === "contact" ? (byEmail ? "customer_email" : "customer_phone") : "";
    if (field) (form.current?.elements.namedItem(field) as HTMLInputElement | null)?.focus();
  };
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) || "").trim();
    if (v("website")) { setState("done"); return; } // honeypot
    const name = v("customer_name"), email = byEmail ? v("customer_email") : "", phone = byEmail ? "" : v("customer_phone");
    if (!name) return fail("name", L("Please type your name.", "Escribe tu nombre."));
    if (!validContact(email, phone))
      return fail("contact", byEmail ? L("Please check your email address.", "Revisa tu correo electrónico.") : L("Please check your phone number. It needs 10 digits.", "Revisa tu número de teléfono. Debe tener 10 dígitos."));
    if (!day || !part) return fail("time", L("Please choose a day and a time.", "Elige un día y una hora."));
    if (Date.now() - startedAt < 3000) return fail("send", L("One moment, then tap the button again.", "Un momento y toca el botón otra vez."));
    const fp = `dda-inq-${productId}-pickup-${email.toLowerCase() || phone}`;
    try {
      if (Date.now() - Number(localStorage.getItem(fp) || 0) < 600000)
        return fail("send", L("We already have your request. To change it, text or call us.", "Ya recibimos tu solicitud. Para cambiarla, escríbenos o llámanos."));
    } catch {}
    const note = v("message"), id = crypto.randomUUID();
    setRefId(id);
    setState("sending");
    const sb = supabaseConfigured() ? createClient() : null;
    const r = await sb?.from("pickup_requests").insert({
      id, product_id: UUID.test(productId) ? productId : null,
      customer_name: name.slice(0, 200), customer_email: email || null, customer_phone: phone || null, contact_consent: true,
      preferred_time: pickupLabel(day, part, false),
      message: `[Pickup request] ${title} | id:${productId} | price:${price ?? "contact"} (/products/${slug}) ${sourceLabel()}${es ? " · Spanish" : ""}${note ? ` — ${note}` : ""}`.slice(0, 2000),
      status: "new",
    });
    if (!r || r.error) return fail("send", L("It didn’t go through. Please try again, or text or call us.", "No se envió. Inténtalo otra vez, o escríbenos o llámanos."));
    try { localStorage.setItem(fp, String(Date.now())); } catch {}
    trackConversion("inquiry_submit", { form: "inquiry" });
    setState("done");
  }
  if (state === "done") return <RequestReceipt kind="pickup" reference={refId} when={day && part ? pickupLabel(day, part, es) : ""} close={() => setState("idle")} />;
  const Bad = ({ at }: { at: string }) => error?.at === at
    ? <p role="alert" id={`bad-${at}`} className="mt-2 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-[17px] font-semibold text-[var(--danger)]">{error.text}</p> : null;
  const chip = (on: boolean) => `min-h-[56px] cursor-pointer rounded-xl border-2 px-2 py-2 text-[17px] font-semibold leading-tight ${on ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]" : "border-[#d0d5dd] bg-white hover:border-[var(--brand)]"}`;
  const label = "mb-1.5 block text-[18px] font-semibold", field = "input !min-h-[56px] !text-[19px]";
  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="card mt-6 grid gap-5 p-5 sm:p-7">
      <div>
        <h2 className="text-[24px] font-bold tracking-tight">{L("Get this item", "Pide este artículo")}</h2>
        <p className="muted mt-1 text-[17px]">{L("Tell us who you are and when works for you. We’ll contact you to agree on a place.", "Dinos quién eres y cuándo puedes. Te contactamos para acordar el lugar.")}</p>
      </div>
      <div><label className="block"><span className={label}>{L("Your name", "Tu nombre")}</span>
        <input name="customer_name" maxLength={120} autoComplete="name" className={field} aria-invalid={error?.at === "name"} /></label><Bad at="name" /></div>
      <div>
        {byEmail
          ? <label key="e" className="block"><span className={label}>{L("Your email", "Tu correo electrónico")}</span>
            <input name="customer_email" maxLength={200} type="email" autoComplete="email" className={field} aria-invalid={error?.at === "contact"} /></label>
          : <label key="p" className="block"><span className={label}>{L("Your phone number", "Tu número de teléfono")}</span>
            <input name="customer_phone" maxLength={40} type="tel" autoComplete="tel" placeholder="512 555 0100" className={field} aria-invalid={error?.at === "contact"} /></label>}
        <Bad at="contact" />
        <button type="button" onClick={() => { setByEmail(!byEmail); setError(null); }} className="mt-1 min-h-11 cursor-pointer text-[17px] font-semibold text-[var(--brand)]">
          {byEmail ? L("Use my phone number", "Usar mi teléfono") : L("Use email instead", "Usar mi correo")}</button>
      </div>
      <fieldset className="min-w-0"><legend className={label}>{L("Which day works for you?", "¿Qué día puedes?")}</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {days.map((d) => <button key={d.id} type="button" aria-pressed={day === d.id} className={chip(day === d.id)}
            onClick={() => { setDay(d.id); if (part && !partsFor(d).includes(part)) setPart(""); setError(null); }}>{es ? d.es : d.en}</button>)}
        </div></fieldset>
      <fieldset className="min-w-0"><legend className={label}>{L("What time?", "¿A qué hora?")}</legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {parts.map((k) => <button key={k} type="button" aria-pressed={part === k} className={chip(part === k)} onClick={() => { setPart(k); setError(null); }}>
            {es ? PARTS[k].es : PARTS[k].en}<span className="block font-normal text-[16px]">{es ? PARTS[k].esHours : PARTS[k].hours}</span></button>)}
        </div><Bad at="time" /></fieldset>
      <label className="block"><span className={label}>{L("Anything to ask? (optional)", "¿Alguna pregunta? (opcional)")}</span>
        <textarea name="message" rows={2} maxLength={1500} className={field} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div>
        <button disabled={state === "sending"} className="btn min-h-[62px] w-full !text-[20px]">{state === "sending" ? L("Sending…", "Enviando…") : L("Send my request", "Enviar mi solicitud")}</button>
        <Bad at="send" />
        <p className="muted mt-3 text-[16px] leading-6">
          {L("You test it before you pay. It’s a final sale, sold as is. Sending this doesn’t hold the item. By sending, you agree that we may contact you about it. ",
            "Lo pruebas antes de pagar. La venta es final y se vende tal cual. Enviar esto no aparta el artículo. Al enviar, aceptas que te contactemos sobre él. ")}
          <a href="/safety" className="whitespace-nowrap font-semibold underline">{L("Full rules", "Reglas completas")}</a></p>
      </div>
    </form>
  );
}
