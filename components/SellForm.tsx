"use client";
import { Exchange } from "./Exchange";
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
    if (!trade.id && !String(f.get("details") || "").trim()) {
      setState("error");
      setMsg("Please include a message.");
      return;
    }
    if (
      !payload.model ||
      !payload.customer_name ||
      !validContact(payload.customer_email, payload.customer_phone)
    ) {
      setState("error");
      setMsg("Enter your name, exact model and a valid email or phone.");
      return;
    }
    if (String(f.get("website") || "")) {
      setState("done");
      setMsg("Submission received.");
      return;
    }
    if (Date.now() - startedAt < 3000) {
      setState("error");
      setMsg("Please take a moment to review, then submit again.");
      return;
    }
    try {
      const last = Number(localStorage.getItem("dda-sell-last") || 0);
      if (Date.now() - last < 60000) {
        setState("error");
        setMsg("Please wait a minute between submissions, or email us.");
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
      setMsg("Maximum 6 photos.");
      return;
    }
    for (const file of photos) {
      if (
        !ALLOWED.includes(file.type) &&
        !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
      ) {
        setState("error");
        setMsg(`"${file.name}" is not a supported image (JPG/PNG/WebP/HEIC).`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setState("error");
        setMsg(`"${file.name}" is over 5MB. Please use a smaller photo.`);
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
              setMsg(`Photo upload failed. Try a smaller photo or email us.`);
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
      className="card mt-9 grid gap-4 min-w-0 p-4 md:p-8"
    >
      <h3 className="text-xl font-bold">Send details for review</h3>
      <label className="grid gap-1">
        <span className="label">Message for DigitalDen</span>
        <textarea
          className="input"
          rows={3}
          name="details"
          maxLength={1100}
          required={!trade.id}
          placeholder="Tell us about your item, damage, accessories or repairs…"
        />
      </label>
      <p className="muted text-sm">
        Show the front, back, accessories and any damage. Hide personal details
        and serial numbers.
      </p>
      <label className="grid gap-1">
        <span className="label">Photos</span>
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
        <span className="text-xs text-[var(--text-3)]">
          Up to 6 photos, 5MB each. Photos are stored privately and only seen by
          DigitalDen.
        </span>
      </label>
      <details className="rounded-2xl border border-[var(--border)] p-4">
        <summary className="cursor-pointer font-semibold">
          {t("optionalDetails")}
        </summary>
        <div className="mt-4 grid gap-4">
          <label className="grid gap-1">
            <span className="label">What is included</span>
            <input
              name="included"
              className="input"
              placeholder="Box, charger, controller…"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Pickup ZIP (optional)
              <input
                name="zip"
                pattern="[0-9]{5}"
                maxLength={5}
                inputMode="numeric"
                className="input"
              />
            </label>
            <label>
              When can you meet? (optional)
              <input
                name="availability"
                maxLength={100}
                placeholder="Saturday afternoon"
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
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="grid gap-1">
          <span className="label">Your name *</span>
          <input
            name="customer_name"
            maxLength={120}
            required
            autoComplete="name"
            className="input"
          />
        </label>
        <label className="grid gap-1">
          <span className="label">Email (or use phone below)</span>
          <input
            name="customer_email"
            maxLength={200}
            type="email"
            autoComplete="email"
            className="input"
          />
        </label>
        <label className="grid gap-1">
          <span className="label">Phone (or use email above)</span>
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
      <Exchange seller />
      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          required
          name="ownership"
          className="shrink-0 self-start mt-1"
        />
        {lang === "es"
          ? "Soy el propietario, está pagado y acepto las reglas de intercambio."
          : "I own this item outright, have disclosed known defects and agree to the exchange rules."}
      </label>
      <ContactConsent
        purpose="selling your device"
        purposeEs="la venta de tu dispositivo"
      />
      <button
        disabled={state === "sending"}
        className="btn justify-center py-4 disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Send to DigitalDen"}
      </button>
      <p className="text-center text-sm text-[var(--text-3)]">
        Prefer email?{" "}
        <a className="font-bold text-[var(--brand)]" href={mailto}>
          digitaldenaustin@gmail.com
        </a>
      </p>
    </form>
  );
}
