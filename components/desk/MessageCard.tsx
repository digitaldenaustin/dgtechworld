"use client";
import { useState } from "react";
import { isNew, setMessage, type Message } from "@/lib/desk";
import { validContact } from "@/lib/contactValidation";
import { smsTo } from "@/lib/waitlist";
import { Problem, useDesk } from "./Desk";

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
/** The website form puts product codes in front of what the buyer wrote. */
const readable = (t: string) => t.replace(/^\[(Inquiry|Pickup request)\].*?\| id:\S+ \| price:.*?\(\/products\/[^)]*\)[\s·—-]*/, (_, k) => k === "Pickup request" ? "Wants to pick it up. " : "").trim();
export function MessageCard({ m }: { m: Message }) {
  const { desk, reload, say } = useDesk();
  const item = desk.products.find((p) => p.id === m.product), selling = m.table === "sell_submissions";
  const first = m.name.trim().split(/\s+/)[0], hi = /^[\p{L}'’-]{2,}$/u.test(first) ? `Hi ${first}!` : "Hi!";
  const [body, setBody] = useState(() => selling
    ? `${hi} It’s DigitalDen. Thanks for telling us about your ${m.title}. Which day works for you to meet at a public place near you? We check it together and agree on the final price there.`
    : item?.status === "sold" ? `${hi} It’s DigitalDen. The ${item.title} just sold. Would you like us to tell you when we get another one?`
      : `${hi} It’s DigitalDen. Thanks for asking${item ? ` about the ${item.title}, $${item.price}` : ""}. Which day works for you to see it at a public place near you? You can test it before you pay.`);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const mark = async (to: "contacted" | "done" | "ignore", done: string) => {
    setBusy(true);
    const e = await setMessage([m], to);
    await reload();
    setBusy(false); setError(e);
    if (!e) say(done);
  };
  const phone = m.phone && validContact(null, m.phone), email = m.email && validContact(m.email, null);
  const opened = () => { if (isNew(m)) void mark("contacted", "Opened. Press send there. It’s now under Waiting for them."); };
  return (
    <article className="card grid gap-3 p-4 [overflow-wrap:anywhere]">
      <div><h2 className="font-bold leading-snug">{selling ? `${m.name} wants to sell ${m.title}` : item ? `${m.name} is asking about ${item.title}` : `${m.name} sent a message`}</h2>
        <p className="muted text-sm">{when(m.at)}{m.quote ? ` · The website showed ${m.quote}` : ""}{m.photos ? ` · ${m.photos} photo${m.photos > 1 ? "s" : ""}` : ""}</p></div>
      {readable(m.detail) && <p className="text-[15px]">{readable(m.detail)}</p>}
      {m.consent && (phone || email) ? <>
        <label className="grid gap-1.5"><span className="label">Your reply</span><textarea className="input" rows={4} maxLength={900} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2">
          {phone && <a className="btn" href={smsTo(m.phone, body)} onClick={opened}>Text {m.phone}</a>}
          {email && <a className={phone ? "btn-ghost" : "btn"} href={`mailto:${encodeURIComponent(m.email).replace("%40", "@")}?subject=${encodeURIComponent("DigitalDen: " + (m.title || item?.title || "your message"))}&body=${encodeURIComponent(body)}`} onClick={opened}>Email</a>}
          {phone && <a className="btn-ghost" href={`tel:${m.phone.replace(/[^+0-9]/g, "")}`}>Call</a>}
        </div></> : <p className="muted text-sm">They didn’t agree to be contacted, so there is no reply button.</p>}
      <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
        <button className="btn-ghost btn-sm" disabled={busy} onClick={() => void mark("done", "Closed.")}>Finished</button>
        <button className="btn-ghost btn-sm" disabled={busy} onClick={() => void mark("ignore", "Removed from your list.")}>Not interested</button>
        {selling && m.photos > 0 && <a className="btn-ghost btn-sm" href={`/admin/marketing#inquiry-${m.id}`}>See photos</a>}
      </div>
      <Problem>{error}</Problem>
    </article>
  );
}
