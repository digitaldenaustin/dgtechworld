"use client";
import { useState } from "react";
import { channelName, changePrice, editItem, finishTask, hideItem, isLive, isPosted, PLACES, reminders, saleOf, saveNumbers, sellItem, totalCost, undoSale } from "@/lib/desk";
import { amount } from "@/lib/speech";
import { dollarsToCents } from "@/lib/store";
import type { Product } from "@/lib/types";
import { Field, Modal, Problem, Thumb, usd, useDesk } from "./Desk";

const fmt = (c: number | null) => (c == null ? "" : String(c / 100));

/** One tap records the sale. The dialog then shows it, with a correction and an undo. */
export function SoldItem({ p, wasLive, close }: { p: Product; wasLive: boolean; close: () => void }) {
  const { desk, reload, say } = useDesk();
  const now = desk.products.find((x) => x.id === p.id) ?? p, sale = saleOf(desk, now);
  const [price, setPrice] = useState(() => fmt(dollarsToCents(sale?.salePrice ?? p.price)));
  const [cost, setCost] = useState(() => fmt(dollarsToCents(p.purchaseCost)));
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const a = amount(price), c = amount(cost);
  const changed = !!sale && (a !== dollarsToCents(sale.salePrice) || (c != null && (c !== dollarsToCents(now.purchaseCost) || !now.costVerified)));
  const act = async (f: () => Promise<string>, done: string) => {
    setBusy(true);
    const e = await f();
    await reload();
    setBusy(false);
    if (e) return setError(e);
    say(done); close();
  };
  const finish = () => {
    if (!sale || !changed) return close();
    if (!a || Number.isNaN(a) || Number.isNaN(c)) return setError("Type the amounts as numbers.");
    void act(() => saveNumbers(now, sale, a, c), "Sale updated.");
  };
  const profit = a && !Number.isNaN(a) && c != null && !Number.isNaN(c) ? a - totalCost(now, c) : null;
  const todo = reminders(desk).filter((r) => r.p.id === p.id && r.t.action === "mark_sold");
  return (
    <Modal title="Sold" close={finish} busy={busy}>
      <div className="flex items-center gap-3"><Thumb src={now.images[0]} name={now.title} /><div className="min-w-0"><b className="block">{now.title}</b>
        <p role="status" className="text-2xl font-bold tracking-tight">{profit == null ? "Type what you paid to see your profit" : profit >= 0 ? `You made ${usd(profit)}` : `You lost ${usd(-profit)}`}</p></div></div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Sold for"><input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
        <Field label="You paid"><input className="input" inputMode="decimal" placeholder="$" value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
      </div>
      <Problem>{error}</Problem>
      <ul>
        <li className="flex justify-between gap-3 border-b border-[var(--line)] py-3"><span><b className="block">Website</b><span className="muted text-sm">Taken down, so no one asks to buy it.</span></span><span className="chip chip-success self-center">Done</span></li>
        {todo.map(({ t }) => <li key={t.id} className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-3"><span><b className="block">{channelName(t.channel).replace(" post", "")}</b><span className="muted text-sm">Mark it sold there. A reminder stays on Home.</span></span>
          <button className="btn-ghost btn-sm shrink-0" disabled={busy} onClick={async () => { setBusy(true); setError(await finishTask(t)); await reload(); setBusy(false); }}>I did it</button></li>)}
      </ul>
      <div className="flex gap-2">
        <button className="btn flex-1" disabled={busy} onClick={finish}>{busy ? "Saving…" : changed ? "Save" : "Done"}</button>
        {sale && <button className="btn-ghost" disabled={busy} onClick={() => void act(() => undoSale(now, sale, wasLive), wasLive ? "Undone. It’s back on your website." : "Undone.")}>Undo sale</button>}
      </div>
    </Modal>
  );
}

export function PriceItem({ p, close }: { p: Product; close: () => void }) {
  const { desk, reload, say } = useDesk();
  const was = dollarsToCents(p.price), cost = dollarsToCents(p.purchaseCost);
  const [price, setPrice] = useState(fmt(was)), [busy, setBusy] = useState(false), [error, setError] = useState(""), [sure, setSure] = useState(false);
  const n = amount(price);
  const save = async () => {
    if (!n || Number.isNaN(n)) return setError("Type the price as a number.");
    if (n === was) return close();
    if (was && !sure && (n > was * 1.5 || n < was * 0.5)) { setSure(true); return setError(`That is a big change from ${usd(was)}. Tap again if ${usd(n)} is right.`); }
    setBusy(true);
    const e = await changePrice(desk, p, n);
    await reload();
    setBusy(false);
    if (e) { setError(e); return; }
    say(isLive(p) ? "Your website shows the new price." : "Price saved.");
    close();
  };
  const others = PLACES.filter((c) => isPosted(desk, p, c));
  return (
    <Modal title="Change price" close={close} busy={busy}>
      <b>{p.title}</b>
      <Field label="New price"><input autoFocus className="input" inputMode="decimal" placeholder="$" value={price} onChange={(e) => { setPrice(e.target.value); setSure(false); setError(""); }} onKeyDown={(e) => { if (e.key === "Enter") void save(); }} /></Field>
      {!!n && cost != null && <p>Your profit would be <b>{usd(n - totalCost(p, cost))}</b>.</p>}
      {others.length > 0 && <p className="muted text-sm">You’ll get a reminder to change it on {others.map((c) => channelName(c).replace(" post", "")).join(" and ")}.</p>}
      <Problem>{error}</Problem>
      <button className="btn" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Change price"}</button>
    </Modal>
  );
}

export function EditItem({ p, close }: { p: Product; close: () => void }) {
  const { reload, say } = useDesk();
  const [title, setTitle] = useState(p.title), [condition, setCondition] = useState(p.condition), [text, setText] = useState(p.description ?? p.summary ?? "");
  const [cost, setCost] = useState(fmt(dollarsToCents(p.purchaseCost)));
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const act = async (f: () => Promise<string>, done: string) => {
    setBusy(true);
    const e = await f();
    await reload();
    setBusy(false);
    if (e) return setError(e);
    say(done); close();
  };
  const c = amount(cost), kinds = ["Like New", "Excellent", "Good", "Fair", "Defective / parts"];
  return (
    <Modal title="Edit item" close={close} busy={busy}>
      <Field label="Name"><input className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Condition"><select className="input" value={condition} onChange={(e) => setCondition(e.target.value)}>{[...new Set([...kinds, p.condition])].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="You paid (private)"><input className="input" inputMode="decimal" placeholder="$" value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
      </div>
      <Field label="Text buyers will read"><textarea className="input" rows={6} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <Problem>{error}</Problem>
      <button className="btn" disabled={busy} onClick={() => {
        if (Number.isNaN(c)) return setError("Type what you paid as a number.");
        void act(async () => (await editItem(p, { title, condition, description: text })) || (c != null && (c !== dollarsToCents(p.purchaseCost) || !p.costVerified) ? saveNumbers(p, undefined, null, c) : ""), "Saved.");
      }}>{busy ? "Saving…" : "Save"}</button>
      <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
        {isLive(p) && <button className="btn-ghost btn-sm" disabled={busy} onClick={() => void act(() => hideItem(p), "Hidden from your website.")}>Hide from website</button>}
        <button className="btn-ghost btn-sm" disabled={busy} onClick={() => void act(() => hideItem(p, true), "Moved to the archive.")}>Archive</button>
        <a className="btn-ghost btn-sm" href="/admin/inventory">Photos and more details</a>
      </div>
    </Modal>
  );
}
