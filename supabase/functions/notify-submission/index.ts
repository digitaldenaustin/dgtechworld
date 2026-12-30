import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";
Deno.serve(async (req) => {
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (
    !secret ||
    req.method !== "POST" ||
    req.headers.get("x-webhook-secret") !== secret
  )
    return new Response("unauthorized", { status: 401 });
  try {
    const p = await req.json();
    const table = p.table;
    const r = { ...p.record };
    if (
      p.type !== "INSERT" ||
      ![
        "device_requests",
        "sell_submissions",
        "pickup_requests",
        "site_events",
      ].includes(table) ||
      !/^[a-f0-9-]{36}$/i.test(r.id)
    )
      return new Response("ignored", { status: 400 });
    // Website activity: a finished quote or a contact tap, with no contact details.
    const activity = table === "site_events";
    if (activity) r.message = r.summary;
    if (table === "device_requests") {
      r.model = r.wanted;
      r.details = r.notes;
      if (String(r.contact).includes("@")) r.customer_email = r.contact;
      else r.customer_phone = r.contact;
    }
    if (
      !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(
        r.customer_email || "",
      )
    )
      r.customer_email = null;
    const consent =
      r.contact_consent === true ||
      (table === "device_requests" && r.consent === true);
    const NL = String.fromCharCode(10);
    const firstLine = String(r.message ?? "").split(NL)[0];
    const nType = activity
      ? ({
          quote: "Quote finished",
          text: "Text button tapped",
          call: "Call button tapped",
          email: "Email button tapped",
          social: "Instagram/Facebook button tapped",
        }[r.kind as string] ?? "Website activity")
      : table === "device_requests"
        ? "Device request"
        : table === "sell_submissions"
          ? "Sell Your Tech"
          : firstLine.startsWith("[Pickup request]")
            ? "Pickup request"
            : firstLine.startsWith("[Inquiry]")
              ? "Question / inquiry"
              : String(r.inquiry_type ?? r.type ?? "Customer inquiry");
    let nProd =
      [r.brand, r.model].filter(Boolean).join(" ") ||
      String(r.product_name ?? r.product_title ?? r.listing_title ?? "");
    if (!nProd && firstLine.includes("|"))
      nProd = firstLine
        .slice(firstLine.indexOf("]") + 1)
        .split("|")[0]
        .trim();
    if (nProd.includes("@")) nProd = "";
    nProd = nProd.slice(0, 120);
    let nPrice = "";
    const nRp =
      r.asking_price_cents != null
        ? r.asking_price_cents / 100
        : (r.asking_price ?? r.price ?? r.product_price);
    if (nRp != null && nRp !== "")
      nPrice = String(nRp).startsWith("$") ? String(nRp) : "$" + nRp;
    if (!nPrice && firstLine.includes("price:"))
      nPrice = firstLine
        .slice(firstLine.indexOf("price:") + 6)
        .split("|")[0]
        .split(")")[0]
        .trim();
    const nName = String(r.customer_name ?? r.name ?? "");
    const nPhone = String(r.customer_phone ?? r.phone ?? "");
    const nEmail = String(r.customer_email ?? r.email ?? "");
    const nPickup = String(r.preferred_time ?? r.pickup_time ?? "");
    const nMessage = String(
      r.message ??
        [r.condition, r.defects, r.details].filter(Boolean).join(" — ") ??
        "",
    );
    const nPhotos = Array.isArray(r.photo_urls)
      ? r.photo_urls.length
      : Array.isArray(r.photos)
        ? r.photos.length
        : Number(r.photo_count ?? 0) || 0;
    const adminUrl = activity
      ? "https://dgtechworld.com/admin/traffic"
      : table === "device_requests"
        ? "https://dgtechworld.com/admin/tools"
        : `https://dgtechworld.com/admin/marketing#inquiry-${r.id}`;
    const phoneDigits = nPhone.replace(/[^0-9]/g, "");
    const phoneIntl =
      phoneDigits.length === 10
        ? "1" + phoneDigits
        : /^1\d{10}$/.test(phoneDigits)
          ? phoneDigits
          : "";
    const details = [
      `New ${nType} - DigitalDen`,
      `Reference: ${r.id}`,
      nName ? `Name: ${nName}` : "",
      nPhone ? `Phone: ${nPhone}` : "",
      nEmail ? `Email: ${nEmail}` : "",
      nProd ? `Product: ${nProd}` : "",
      nPrice ? `Price: ${nPrice}` : "",
      nMessage ? `Message: ${nMessage}` : "",
      nPickup ? `Pickup time: ${nPickup}` : "",
      activity ? `Came from: ${r.source}` : `Photos: ${nPhotos}`,
      activity ? `Language: ${r.lang === "es" ? "Spanish" : "English"}` : "",
      activity && r.kind !== "quote"
        ? "A tap does not mean a message was sent. Check your phone."
        : "",
      `Admin: ${adminUrl}`,
    ]
      .filter(Boolean)
      .join(NL);
    const esc = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const detailsHtml = `<pre style="font-family:Arial,sans-serif;white-space:pre-wrap">${esc(details)}</pre><p>${phoneIntl ? `<a href="tel:+${phoneIntl}">Call</a> · <a href="sms:+${phoneIntl}">Text</a> · ` : ""}<a href="${adminUrl}">View Inquiry</a></p>`;
    const subject = `New ${nType} - DigitalDen [Ref ${r.id}]`;

    const sbUrl = Deno.env.get("SUPABASE_URL");
    const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const sbHeaders = {
      apikey: sbKey ?? "",
      Authorization: `Bearer ${sbKey}`,
      "Content-Type": "application/json",
    };
    const claim = async (channel: string) => {
      const res = await fetch(
        `${sbUrl}/rest/v1/notification_log?on_conflict=inquiry_id,channel`,
        {
          method: "POST",
          headers: {
            ...sbHeaders,
            Prefer: "resolution=ignore-duplicates,return=representation",
          },
          body: JSON.stringify({
            inquiry_id: r.id,
            channel,
            status: "pending",
          }),
        },
      );
      if (!res.ok)
        throw new Error(
          `notification_log insert ${channel}: ${res.status} ${await res.text()}`,
        );
      const rows = await res.json();
      return Array.isArray(rows) && rows.length > 0;
    };
    const mark = async (channel: string, status: string) => {
      const res = await fetch(
        `${sbUrl}/rest/v1/notification_log?inquiry_id=eq.${r.id}&channel=eq.${channel}`,
        {
          method: "PATCH",
          headers: sbHeaders,
          body: JSON.stringify({ status }),
        },
      );
      if (!res.ok) throw Error("log failed");
    };
    const run = async (channel: string, fn: () => Promise<void>) => {
      try {
        if (!(await claim(channel))) return "duplicate";
      } catch {
        return "log_error";
      }
      let status = "failed";
      // Gmail and Telegram refuse some messages in a burst, so try three times.
      for (let i = 0; i < 3 && status !== "sent"; i++) {
        if (i) await new Promise((ok) => setTimeout(ok, i * 3000 + Math.random() * 3000));
        try {
          await fn();
          status = "sent";
        } catch (e) {
          console.error("attempt", i + 1, channel, String(e).slice(0, 160));
        }
      }
      try {
        await mark(channel, status);
      } catch {
        console.error("log error", channel, r.id);
      }
      return status;
    };
    const email = run("email", async () => {
      const pass = Deno.env.get("SMTP_PASS");
      if (!pass) throw new Error("SMTP_PASS not set");
      const client = new SMTPClient({
        connection: {
          hostname: "smtp.gmail.com",
          port: 465,
          tls: true,
          auth: { username: "digitaldenaustin@gmail.com", password: pass },
        },
      });
      try {
        await client.send({
          from: "DigitalDen <digitaldenaustin@gmail.com>",
          to: "digitaldenaustin@gmail.com",
          replyTo: r.customer_email || undefined,
          subject,
          content: details,
          html: detailsHtml,
        });
      } finally {
        try {
          await client.close();
        } catch {}
      }
    });
    const telegram = run("telegram", async () => {
      const token = Deno.env.get("TELEGRAM_BOT_TOKEN"),
        chat = Deno.env.get("TELEGRAM_CHAT_ID");
      if (!token || !chat) throw Error("Owner setup missing");
      const msg = details.slice(0, 3900);
      const res = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chat,
            text: msg,
            disable_web_page_preview: true,
            reply_markup: {
              inline_keyboard: [
                ...(phoneIntl
                  ? [
                      [
                        {
                          text: "Call / text seller or buyer",
                          url: "https://dgtechworld.com/admin/reply/" + r.id,
                        },
                      ],
                    ]
                  : []),
                [{ text: activity ? "View activity" : "View Inquiry", url: adminUrl }],
              ],
            },
          }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok)
        throw new Error(
          `Telegram sendMessage failed: ${res.status} ${data?.description ?? ""}`,
        );
    });
    const customerEmail =
      consent && r.customer_email
        ? run("customer_email", async () => {
            const pass = Deno.env.get("SMTP_PASS");
            if (!pass) throw new Error("SMTP_PASS not set");
            const client = new SMTPClient({
              connection: {
                hostname: "smtp.gmail.com",
                port: 465,
                tls: true,
                auth: {
                  username: "digitaldenaustin@gmail.com",
                  password: pass,
                },
              },
            });
            try {
              await client.send({
                from: "DigitalDen <digitaldenaustin@gmail.com>",
                to: r.customer_email,
                replyTo: "digitaldenaustin@gmail.com",
                subject: `Request received - DigitalDen [Ref ${r.id}]`,
                content: [
                  "DigitalDen received your " +
                    nType.toLowerCase() +
                    " request.",
                  "Reference: " + r.id,
                  "We review requests individually. This receipt does not confirm an appointment, price, reservation or purchase.",
                  "We will agree on a convenient, safe place by text. There is nothing to pay ahead. Questions? Call or text (512) 593-7387.",
                  "If you did not submit this request, no action is required.",
                ].join(NL),
              });
            } finally {
              try {
                await client.close();
              } catch {}
            }
          })
        : "skipped";
    const work = Promise.all([email, telegram, customerEmail]);
    // Keep retrying even if the database webhook stops waiting for an answer.
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil(work);
    const results = await work;
    console.log("notify", table, r.id, ...results);
    return Response.json({ id: r.id, results });
  } catch {
    return new Response("Notification failed", { status: 500 });
  }
});
