"use client";
import { describe, type Request } from "@/lib/trade";
import { sourceLabel } from "@/lib/acquisition";
import { useState } from "react";
import { ContactConsent, saveContactIfRemembered } from "./ContactConsent";
import { validContact } from "@/lib/contactValidation";
import { RequestReceipt } from "./RequestReceipt";
import { trackConversion } from "@/lib/analytics";
import { useLang } from "./Language";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
export function SellForm({ trade }: { trade: Request }) {
  const { t, lang } = useLang();
  const L = (en: string, sp: string) => (lang === "es" ? sp : en);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
  const [msg, setMsg] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [refId, setRefId] = useState("");
  const [startedAt] = useState(() => Date.now());
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setMsg("");
    const f = new FormData(e.currentTarget);
    const { assessment, ...device } = describe(trade);
    const payload = {
      id: crypto.randomUUID(),
      customer_name: String(f.get("customer_name") || "").trim(),
      customer_email: String(f.get("customer_email") || "").trim() || null,
      contact_consent: f.get("contact_consent") === "yes",
      customer_phone: String(f.get("customer_phone") || "").trim() || null,
      ...device,
      brand: null,
      included_accessories: String(f.get("included") || "").trim() || null,
      details: [
        sourceLabel(),
        assessment,
        f.get("zip") && "ZIP " + f.get("zip"),
        f.get("availability") && "Meet " + f.get("availability"),
        String(f.get("details") || "").trim(),
      ]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 1820),
      asking_price_cents: null,
      status: "new",
    };
    if (
      !payload.model ||
      !payload.customer_name ||
      !validContact(payload.customer_email, payload.customer_phone)
    ) {
      setState("error");
      setMsg(L("Enter your name and a valid email or phone.", "Escribe tu nombre y un correo o teléfono válido."));
      return;
    }
    if (String(f.get("website") || "")) {
      setState("done");
      setMsg(L("Submission received.", "Datos recibidos."));
      return;
    }
    if (Date.now() - startedAt < 3000) {
      setState("error");
      setMsg(L("Please take a moment to review, then submit again.", "Revisa tus datos un momento y vuelve a enviar."));
      return;
    }
    try {
      const last = Number(localStorage.getItem("dda-sell-last") || 0);
      if (Date.now() - last < 60000) {
        setState("error");
        setMsg(L("Please wait a minute between submissions, or text us.", "Espera un minuto entre envíos, o mándanos un mensaje."));
        return;
      }
    } catch {}
    const ALLOWED = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/heic",
      "image/heif",
    ];
    if (photos.length > 6) {
      setState("error");
      setMsg(L("Maximum 6 photos.", "Máximo 6 fotos."));
      return;
    }
    for (const file of photos) {
      if (
        !ALLOWED.includes(file.type) &&
        !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
      ) {
        setState("error");
        setMsg(L(`"${file.name}" is not a supported image (JPG/PNG/WebP/HEIC).`, `"${file.name}" no es una imagen compatible (JPG/PNG/WebP/HEIC).`));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setState("error");
        setMsg(L(`"${file.name}" is over 5MB. Please use a smaller photo.`, `"${file.name}" pesa más de 5 MB. Usa una foto más pequeña.`));
        return;
      }
    }
    if (supabaseConfigured()) {
      const sb = createClient();
      if (sb) {
        const photoPaths: string[] = [];
        if (photos.length) {
          const folder = crypto.randomUUID();
          for (const [i, file] of photos.entries()) {
            const ext =
              (file.name.split(".").pop() || "jpg")
                .toLowerCase()
                .replace(/[^a-z0-9]/g, "") || "jpg";
            const path = `sell/${folder}/photo-${i + 1}.${ext}`;
            const { error: upErr } = await sb.storage
              .from("sell-submissions")
              .upload(path, file, { contentType: file.type || undefined });
            if (upErr) {
              setState("error");
              setMsg(L("Photo upload failed. Try a smaller photo or text us.", "No se pudo subir la foto. Prueba una más pequeña o mándanos un mensaje."));
              return;
            }
            photoPaths.push(path);
          }
        }
        const { error } = await sb
          .from("sell_submissions")
          .insert({ ...payload, photo_urls: photoPaths });
        if (!error) {
          try {
            localStorage.setItem("dda-sell-last", String(Date.now()));
          } catch {}
          saveContactIfRemembered(f);
          trackConversion("sell_submit", { form: "sell" });
          setRefId(payload.id);
          setState("done");
          return;
        }
      }
    }
    setState("error");
    setMsg(t("inquiryError"));
  }
  const mailto = "mailto:digitaldenaustin@gmail.com";
  if (state === "done")
    return (
      <RequestReceipt
        kind="sell"
        reference={refId}
        close={() => {
          setState("idle");
          setPhotos([]);
        }}
      />
    );
  return (
    <form
      onSubmit={onSubmit}
      className="mt-4 grid gap-4 min-w-0"
    >
      <h3 className="text-xl font-bold">{L("Send details for review", "Envía los detalles")}</h3>
      <label className="grid gap-1">
        <span className="label">{L("Message for DigitalDen", "Mensaje para DigitalDen")}</span>
        <textarea
          className="input"
          rows={3}
          name="details"
          maxLength={1100}
          placeholder={L("Anything else we should know?", "¿Algo más que debamos saber?")}
        />
      </label>
      <p className="muted text-sm">{L("Show the front, back, accessories and any damage. Hide personal details and serial numbers.", "Muestra el frente, la parte trasera, los accesorios y cualquier daño. Oculta datos personales y números de serie.")}</p>
      <label className="grid gap-1">
        <span className="label">{L("Photos", "Fotos")}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple
          className="input"
          onChange={(e) =>
            setPhotos(Array.from(e.target.files ?? []).slice(0, 6))
          }
        />
        {photos.length > 0 && (
          <span className="text-sm text-[var(--text-3)]">
            {photos.map((f) => f.name).join(", ")}
          </span>
        )}
        <span className="text-xs text-[var(--text-3)]">{L("Up to 6 photos, 5MB each. Photos are stored privately and only seen by DigitalDen.", "Hasta 6 fotos de 5 MB cada una. Se guardan en privado y solo las ve DigitalDen.")}</span>
      </label>
      <details className="rounded-2xl border border-[var(--border)] p-4">
        <summary className="cursor-pointer font-semibold">
          {t("optionalDetails")}
        </summary>
        <div className="mt-4 grid gap-4">
          <label className="grid gap-1">
            <span className="label">{L("What is included", "Qué incluye")}</span>
            <input
              name="included"
              className="input"
              placeholder={L("Box, charger, controller…", "Caja, cargador, control…")}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>{L("Pickup ZIP (optional)", "Código postal (opcional)")}<input
                name="zip"
                pattern="[0-9]{5}"
                maxLength={5}
                inputMode="numeric"
                className="input"
              />
            </label>
            <label>{L("When can you meet? (optional)", "¿Cuándo puedes vernos? (opcional)")}<input
                name="availability"
                maxLength={100}
                placeholder={L("Saturday afternoon", "Sábado por la tarde")}
                className="input"
              />
            </label>
          </div>
          <input
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
            placeholder="Leave blank"
          />
        </div>
      </details>
      <div className="grid gap-4">
        <label className="grid gap-1">
          <span className="label">{L("Your name *", "Tu nombre *")}</span>
          <input
            name="customer_name"
            maxLength={120}
            required
            autoComplete="name"
            className="input"
          />
        </label>
        <label className="grid gap-1">
          <span className="label">{L("Email (or use phone below)", "Correo (o usa el teléfono)")}</span>
          <input
            name="customer_email"
            maxLength={200}
            type="email"
            autoComplete="email"
            className="input"
          />
        </label>
        <label className="grid gap-1">
          <span className="label">{L("Phone (or use email above)", "Teléfono (o usa el correo)")}</span>
          <input
            name="customer_phone"
            maxLength={40}
            type="tel"
            autoComplete="tel"
            className="input"
          />
        </label>
      </div>
      {state === "error" && (
        <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{msg}</p>
      )}
      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          required
          name="ownership"
          className="shrink-0 self-start mt-1"
        />
        <span>
          {L("It is mine, paid off, I shared any known defects, and I agree to the ", "Es mío, está pagado, informé los defectos conocidos y acepto los ")}
          <a href="/safety" target="_blank" rel="noopener" className="underline">{L("terms", "términos")}</a>.
        </span>
      </label>
      <ContactConsent
        purpose="selling your device"
        purposeEs="la venta de tu dispositivo"
      />
      <button
        disabled={state === "sending"}
        className="btn justify-center py-4"
      >
        {state === "sending" ? L("Sending…", "Enviando…") : L("Send to DigitalDen", "Enviar a DigitalDen")}
      </button>
      <p className="text-center text-sm text-[var(--text-3)]">{L("Prefer email?", "¿Prefieres correo?")}{" "}
        <a className="font-bold text-[var(--brand)]" href={mailto}>
          digitaldenaustin@gmail.com
        </a>
      </p>
    </form>
  );
}
