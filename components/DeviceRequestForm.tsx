"use client";
import { FormEvent, useState } from "react";
import { ContactConsent, saveContactIfRemembered } from "./ContactConsent";
import {RequestReceipt} from "./RequestReceipt";
import { trackConversion } from "@/lib/analytics";
import { useLang } from "./Language";
import { createClient } from "@/lib/supabase/client";

type Props = { search?: string; category?: string; maxPrice?: string; defaultOpen?: boolean };

export function RequestIntro() {
  const es = useLang().lang === "es";
  return <>
    <p className="eyebrow">{es ? "Solicitar equipo" : "Request a device"}</p>
    <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">{es ? "¿Buscas algo en especial?" : "Looking for something specific?"}</h1>
    <p className="muted mt-4 text-lg leading-8">{es ? "Dinos qué quieres y tu presupuesto. Te contactaremos cuando haya un equipo probado que coincida." : "Tell us what you want and your budget. We will contact you when a matching tested device becomes available."}</p>
  </>;
}

export function DeviceRequestForm({ search = "", category = "", maxPrice = "", defaultOpen = false }: Props) {
  const es = useLang().lang === "es";
  const t = (en: string, sp: string) => (es ? sp : en);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending"); setMessage("");
    const form=event.currentTarget; const data=new FormData(form);
    const budget = Number(data.get("budget"));
    const payload = {
      p_name: String(data.get("name") || "").trim(),
      p_contact: String(data.get("contact") || "").trim(),
      p_device: String(data.get("device") || "").trim(),
      p_category: String(data.get("category") || "").trim() || null,
      p_budget_cents: Number.isFinite(budget) && budget > 0 ? Math.round(budget * 100) : null,
      p_condition: String(data.get("condition") || "").trim() || null,
      p_consent: data.get("contact_consent")==="yes", p_notes: String(data.get("notes") || "").trim() || null,
    };
    const digits = payload.p_contact.replace(/\D/g, "").length;
    const phone = /^\+?[0-9\s().-]+$/.test(payload.p_contact) && digits >= 7 && digits <= 15;
    const email = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(payload.p_contact);
    if (!phone && !email) {
      setStatus("error");
      setMessage(t("Please enter a valid phone number or email.", "Escribe un teléfono o correo válido."));
      return;
    }
    const sb = createClient();
    if (!sb) { setStatus("error"); setMessage(t("Requests are temporarily unavailable. Please call or text us instead.", "Las solicitudes no están disponibles ahora. Llámanos o escríbenos.")); return; }
    const { data:id,error } = await sb.rpc("request_device", payload);
    if (error) { setStatus("error"); setMessage(t("We could not save your request. Please check the details and try again.", "No pudimos guardar tu solicitud. Revisa los datos e inténtalo de nuevo.")); return; }
    saveContactIfRemembered(data); trackConversion("device_request_submit",{form:"device_request"}); setStatus("sent"); setMessage(t("Request received. We will contact you when a matching device is available.", "Solicitud recibida. Te avisaremos cuando haya un equipo que coincida."));
    form.reset();setReference(String(id));
  }
  const [reference,setReference]=useState("");
  if(status==="sent") return <RequestReceipt kind="device" reference={reference} close={()=>{setMessage("");setStatus("idle")}}/>;
  const field = "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--brand)]";
  return (
    <details open={defaultOpen} className="group mt-6 rounded-3xl border border-black/10 bg-white p-5 shadow-sm md:p-7">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <span><span className="block text-xl font-bold">{t("Don’t see the device you want?", "¿No ves el equipo que buscas?")}</span><span className="muted mt-1 block text-sm">{t("Tell us what you are looking for and we will notify you when one arrives.", "Dinos qué buscas y te avisamos cuando llegue uno.")}</span></span>
        <span className="shrink-0 rounded-full bg-black px-4 py-2 text-sm font-semibold text-white group-open:hidden">{t("Request a device", "Solicitar equipo")}</span>
        <span className="hidden shrink-0 rounded-full border border-black/15 px-4 py-2 text-sm font-semibold group-open:block">{t("Close", "Cerrar")}</span>
      </summary>
      <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">{t("Your name", "Tu nombre")}<input required name="name" autoComplete="name" className={field + " mt-1.5"} /></label>
        <label className="text-sm font-semibold">{t("Email or phone", "Correo o teléfono")}<input required name="contact" autoComplete="tel email" inputMode="email" className={field + " mt-1.5"} /></label>
        <label className="text-sm font-semibold sm:col-span-2">{t("Device you want", "Equipo que buscas")}<input required name="device" defaultValue={search} placeholder={t("e.g. iPhone 15 Pro 256GB", "p. ej. iPhone 15 Pro 256GB")} className={field + " mt-1.5"} /></label>
        <label className="text-sm font-semibold">{t("Category", "Categoría")}<select name="category" defaultValue={category} className={field + " mt-1.5"}><option value="">{t("Any category", "Cualquier categoría")}</option><option value="Phones">{t("Phones", "Teléfonos")}</option><option value="VR">{t("VR", "VR")}</option><option value="Tablets">{t("Tablets", "Tabletas")}</option><option value="Gaming">{t("Gaming", "Videojuegos")}</option><option value="Computers">{t("Computers", "Computadoras")}</option><option value="Cameras">{t("Cameras", "Cámaras")}</option><option value="Wearables">{t("Wearables", "Relojes")}</option><option value="Audio">{t("Audio", "Audio")}</option><option value="Other">{t("Other", "Otro")}</option></select></label>
        <label className="text-sm font-semibold">{t("Max budget (USD)", "Presupuesto máximo (USD)")}<input name="budget" type="number" min="1" max="100000" step="0.01" inputMode="decimal" defaultValue={maxPrice} placeholder="500" className={field + " mt-1.5"} /></label>
        <label className="text-sm font-semibold">{t("Condition", "Estado")}<select name="condition" className={field + " mt-1.5"}><option value="">{t("Any condition", "Cualquier estado")}</option><option value="Like new">{t("Like new", "Como nuevo")}</option><option value="Excellent">{t("Excellent", "Excelente")}</option><option value="Good">{t("Good", "Bueno")}</option><option value="Fair">{t("Fair", "Aceptable")}</option></select></label>
        <label className="text-sm font-semibold">{t("Notes", "Notas")}<input name="notes" placeholder={t("Storage, color, carrier...", "Capacidad, color, compañía...")} className={field + " mt-1.5"} /></label>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <ContactConsent purpose="this device request" purposeEs="esta solicitud de dispositivo" /><button disabled={status === "sending"} className="min-h-[44px] rounded-full bg-black px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-700">{status === "sending" ? t("Sending...", "Enviando...") : t("Send request", "Enviar solicitud")}</button>
          {message ? <p role="status" className={status === "error" ? "text-sm font-medium text-red-700" : "text-sm font-medium text-emerald-700"}>{message}</p> : null}
        </div>
      </form>
    </details>
  );
}
