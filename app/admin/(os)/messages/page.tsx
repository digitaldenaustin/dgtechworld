"use client";
import Link from "next/link";
import { useState } from "react";
import { MessageCard } from "@/components/desk/MessageCard";
import { Problem, Ready, useDesk } from "@/components/desk/Desk";
import { isNew, isTestMessage, setMessage } from "@/lib/desk";

export default function MessagesPage() {
  return <Ready><Messages /></Ready>;
}
function Messages() {
  const { desk, reload, say } = useDesk();
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const tests = desk.messages.filter(isTestMessage), real = desk.messages.filter((m) => !isTestMessage(m));
  const fresh = real.filter(isNew), waiting = real.filter((m) => !isNew(m));
  return (
    <div className="grid max-w-3xl gap-6">
      <div><h1 className="text-3xl font-bold tracking-tight">Messages</h1><p className="muted mt-1">Everyone who wrote to you on the website, with a reply ready. Nothing is sent until you press send.</p></div>
      {desk.waiting > 0 && <Link href="/admin/waitlist" className="card flex items-center justify-between gap-3 p-4 font-semibold"><span>{desk.waiting === 1 ? "1 buyer is" : `${desk.waiting} buyers are`} waiting for a device</span><span className="text-[var(--brand)]">Open waitlist</span></Link>}
      <section className="grid gap-3"><h2 className="text-lg font-bold">New ({fresh.length})</h2>{fresh.length ? fresh.map((m) => <MessageCard key={m.id} m={m} />) : <p className="card p-4">No one is waiting for an answer.</p>}</section>
      {waiting.length > 0 && <section className="grid gap-3"><h2 className="text-lg font-bold">Waiting for them ({waiting.length})</h2>{waiting.map((m) => <MessageCard key={m.id} m={m} />)}</section>}
      {tests.length > 0 && <details className="card p-4"><summary className="cursor-pointer font-semibold">{tests.length} test message{tests.length > 1 ? "s" : ""}</summary>
        <ul className="my-3 grid gap-1 text-sm">{tests.map((m) => <li key={m.id} className="muted [overflow-wrap:anywhere]">{m.name}{m.title ? `, ${m.title}` : ""}</li>)}</ul>
        <button className="btn-ghost btn-sm" disabled={busy} onClick={async () => { setBusy(true); const e = await setMessage(tests, "ignore"); await reload(); setBusy(false); setError(e); if (!e) say("Test messages closed."); }}>Close all tests</button><Problem>{error}</Problem></details>}
    </div>
  );
}
