"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/buyback";
import { draftMessage, isEmail, smsTo, waitingFor, type Stock, type Waiting } from "@/lib/waitlist";

type Sent = { request_id: string; product_id: string; channel: "text" | "email" | "skip" };
const DONE = { text: "Opened in Messages. Check there that you pressed send.", email: "Approved. The website is emailing this buyer.", skip: "Skipped for this device. They stay on the list." };
const ago = (iso: string) => {
  const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5);
  return d < 1 ? "Asked today" : d === 1 ? "Asked yesterday" : `Asked ${d} days ago`;
};
const money = (c: number) => "$" + (c / 100).toLocaleString("en-US");

export default function WaitlistPage() {
  const [people, setPeople] = useState<Waiting[]>([]);
  const [stock, setStock] = useState<Stock[]>([]);
  const [sent, setSent] = useState<Sent[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let live = true;
    (async () => {
      const sb = db();
      const [a, b, c] = await Promise.all([
        sb?.from("device_requests").select("id,customer_name,contact,wanted,category,max_price_cents,lang,created_at,notes,condition_text").neq("status", "closed").eq("consent", true).order("created_at"),
        sb?.from("products").select("id,title,brand,model,category,storage,price_cents,status,is_published").eq("is_test", false).in("status", ["draft", "pending_verification", "available", "testing", "repair", "not_listed"]).gt("quantity", 0).order("created_at", { ascending: false }),
        sb?.from("waitlist_messages").select("request_id,product_id,channel"),
      ]);
      if (!live) return;
      if (!a || !b || !c || a.error || b.error || c.error) return setState("error");
      setPeople(a.data as Waiting[]);
      setStock(b.data as Stock[]);
      setSent(c.data as Sent[]);
      setState("ready");
    })();
    return () => {
      live = false;
    };
  }, []);
  const rows = useMemo(
    () => stock.map((p) => ({ p, ...waitingFor(p, people) })).filter((r) => r.ready.length || r.overBudget.length),
    [stock, people],
  );
  const record = useCallback(async (request_id: string, product_id: string, channel: Sent["channel"], body: string) => {
    const r = await db()?.from("waitlist_messages").insert({ request_id, product_id, channel, body });
    if (!r || r.error) return r?.error?.message ?? "Could not save. Refresh and try again.";
    setSent((s) => [...s, { request_id, product_id, channel }]);
    return "";
  }, []);
  const matched = new Set(rows.flatMap((r) => r.ready.map((x) => x.id)));
  const others = people.filter((x) => !matched.has(x.id));
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Buyer waitlist</h1>
        <p className="muted mt-1">Buyers who asked for a device you have. Nothing goes out until you approve it.</p>
      </div>
      {state === "loading" && <p className="muted">Loading…</p>}
      {state === "error" && <p role="alert">The waitlist could not load. Refresh to try again.</p>}
      {state === "ready" && !rows.length && (
        <p className="card p-5">No one is waiting for a device you have right now. When you add a device to inventory, its buyers show up here.</p>
      )}
      {rows.map(({ p, ready, overBudget }) => (
        <section key={p.id} className="card p-5">
          <h2 className="text-lg font-bold">{p.title}{p.price_cents ? ", " + money(p.price_cents) : ""}</h2>
          <p className="muted text-sm">
            {ready.length === 1 ? "1 person is waiting for this." : `${ready.length} people are waiting for this.`} {ready.length > 1 && "Longest wait first. "}{!p.is_published && "Not on the website yet."}
          </p>
          {ready.map((x) => (
            <Buyer key={x.id} x={x} p={p} done={sent.find((s) => s.request_id === x.id && s.product_id === p.id)?.channel} record={record} />
          ))}
          {overBudget.length > 0 && (
            <p className="muted mt-4 border-t border-[var(--line)] pt-3 text-sm">
              Over budget, so not included: {overBudget.map((x) => `${x.customer_name} (${money(x.max_price_cents!)})`).join(", ")}.
            </p>
          )}
        </section>
      ))}
      {state === "ready" && others.length > 0 && (
        <section className="card p-5">
          <h2 className="text-lg font-bold">Still looking</h2>
          <ul className="mt-2">
            {others.map((x) => (
              <li key={x.id} className="border-t border-[var(--line)] py-2.5 [overflow-wrap:anywhere]">
                <strong>{x.wanted}</strong>{x.max_price_cents ? `, up to ${money(x.max_price_cents)}` : ""}
                <span className="muted block text-sm">{x.customer_name} · {ago(x.created_at)}</span>
              </li>
            ))}
          </ul>
          <Link href="/admin/marketing#wanted" className="btn-ghost btn-sm mt-3">Close or add requests</Link>
        </section>
      )}
    </div>
  );
}

function Buyer({ x, p, done, record }: {
  x: Waiting; p: Stock; done?: Sent["channel"];
  record: (request: string, product: string, channel: Sent["channel"], body: string) => Promise<string>;
}) {
  const [body, setBody] = useState(() => draftMessage(x, p));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const email = isEmail(x.contact);
  const go = async (channel: Sent["channel"]) => {
    if (busy) return;
    setBusy(true);
    setError(await record(x.id, p.id, channel, body));
    setBusy(false);
  };
  return (
    <div className="mt-4 grid gap-2 border-t border-[var(--line)] pt-4">
      <div className="flex flex-wrap justify-between gap-x-4">
        <h3 className="font-bold">{x.customer_name}</h3>
        <span className="muted text-sm">{ago(x.created_at)}{x.max_price_cents ? `, budget ${money(x.max_price_cents)}` : ""}</span>
      </div>
      <p className="muted text-sm [overflow-wrap:anywhere]">
        Wants: {x.wanted}{x.condition_text ? `, ${x.condition_text}` : ""}{x.notes ? `, ${x.notes}` : ""}. {email ? "Email" : "Text"}: {x.contact}{x.lang === "es" ? ". Prefers Spanish" : ""}
      </p>
      {done ? (
        <p role="status" className="font-semibold text-green-700">{DONE[done]}</p>
      ) : (
        <>
          <label className="grid gap-1 text-sm font-semibold">
            Message
            <textarea className="input !h-48 !text-base font-normal sm:!h-32" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            {email ? (
              <button className="btn" disabled={busy || body.trim().length < 5} onClick={() => go("email")}>Approve and email</button>
            ) : (
              <a className="btn" href={smsTo(x.contact, body)} onClick={() => void go("text")}>Approve and open in Messages</a>
            )}
            <button className="btn-ghost" disabled={busy} onClick={() => go("skip")}>Skip</button>
          </div>
          {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
        </>
      )}
    </div>
  );
}
