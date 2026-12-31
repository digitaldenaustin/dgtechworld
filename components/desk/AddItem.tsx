"use client";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, X } from "lucide-react";
import { addItem, draftProduct } from "@/lib/desk";
import { shrink } from "@/lib/priceTag";
import { amount, parseSaid } from "@/lib/speech";
import { Field, Modal, Problem, usd, useDesk } from "./Desk";
import { PostItem } from "./PostItem";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null };
type Photo = { blob: Blob; url: string };
const recorder = () => { const w = window as unknown as Record<string, (new () => Rec) | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };

export function AddItem({ close }: { close: () => void }) {
  const { reload, say, desk } = useDesk();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [title, setTitle] = useState(""), [condition, setCondition] = useState("Good");
  const [said, setSaid] = useState(""), [cost, setCost] = useState(""), [price, setPrice] = useState("");
  const [text, setText] = useState<string | null>(null);
  const [typed, setTyped] = useState({ cost: false, price: false });
  const [error, setError] = useState(""), [busy, setBusy] = useState(""), [live, setLive] = useState(false), [heard, setHeard] = useState("");
  const [canTalk] = useState(() => !!recorder());
  const [made, setMade] = useState<string>(), [saved, setSaved] = useState<string>();
  const rec = useRef<Rec | null>(null), typedNow = useRef(typed), all = useRef<Photo[]>([]);
  useEffect(() => { typedNow.current = typed; all.current = photos; });
  useEffect(() => () => { rec.current?.stop(); all.current.forEach((p) => URL.revokeObjectURL(p.url)); }, []);
  const hear = (t: string) => {
    setSaid(t);
    const x = parseSaid(t);
    if (!typedNow.current.cost) setCost(x.cost ?? "");
    if (!typedNow.current.price) setPrice(x.price ?? "");
  };
  const talk = () => {
    if (live) return rec.current?.stop();
    const Make = recorder();
    if (!Make) return;
    const r = new Make();
    let done = said.trim();
    r.lang = navigator.language.startsWith("es") ? "es-US" : "en-US";
    r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let now = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const words = e.results[i][0].transcript.trim();
        if (e.results[i].isFinal) { done = (done + " " + words).trim(); hear(done); } else now += " " + words;
      }
      setHeard(now.trim());
    };
    r.onerror = (e) => setHeard(e.error === "not-allowed" ? "The microphone is off for this site. You can type instead." : e.error === "no-speech" ? "I didn’t hear anything. Tap Talk to try again." : "");
    r.onend = () => { setLive(false); rec.current = null; };
    rec.current = r;
    try { r.start(); setLive(true); setHeard("Listening. Say what you paid, your price and the details."); } catch { setHeard("The microphone didn’t start. Tap Talk to try again."); }
  };
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy("photos"); setError("");
    const next: Photo[] = [];
    let bad = 0;
    for (const f of Array.from(files).slice(0, 8 - photos.length))
      try { const blob = await shrink(f); next.push({ blob, url: URL.createObjectURL(blob) }); } catch { bad++; }
    setPhotos((p) => [...p, ...next]);
    setBusy("");
    if (bad) setError(`${bad} photo${bad > 1 ? "s" : ""} couldn’t be opened. Use JPG or PNG.`);
    else if (files.length > 8 - photos.length) setError("Up to 8 photos. The rest were left out.");
  };
  const c = amount(cost), p = amount(price);
  const written = draftProduct({ title, condition, price: p || null, cost: null, said }).description ?? "";
  const save = async (publish: boolean) => {
    if (busy) return;
    rec.current?.stop();
    if (title.trim().length < 3) return setError("Type what it is, like “iPhone 15 Pro 256GB”.");
    if (Number.isNaN(c)) return setError("Type what you paid as a number.");
    if (Number.isNaN(p)) return setError("Type your price as a number.");
    if (publish && !photos.length) return setError("Add at least one photo to put it on the website.");
    if (publish && !p) return setError("Add your price to put it on the website.");
    setBusy("save"); setError("");
    const r = await addItem({ title, condition, price: p || null, cost: c, said, description: text ?? written, photos: photos.map((x) => x.blob) }, publish, made);
    setMade(r.id);
    await reload();
    setBusy("");
    if (r.error) return setError(r.id ? `${r.error} Your item is kept, so tap the button again to finish it.` : r.error);
    if (publish && r.id) return setSaved(r.id);
    say("Saved. It is under Not posted.");
    close();
  };
  const item = saved && desk.products.find((x) => x.id === saved);
  if (item) return <PostItem p={item} close={close} fresh />;
  const twin = title.trim().length > 5 && !made && desk.products.find((x) => x.status !== "sold" && x.title.trim().toLowerCase() === title.trim().toLowerCase());
  return (
    <Modal title="Add item" close={close} busy={busy === "save"}>
      <label className={`grid cursor-pointer place-items-center gap-1 rounded-2xl border-2 border-dashed border-[var(--brand)] bg-[var(--brand-soft)] p-6 text-center focus-within:outline focus-within:outline-2 focus-within:outline-[var(--brand)] ${photos.length >= 8 ? "opacity-60" : ""}`}>
        <ImagePlus className="text-[var(--brand)]" /><strong>{busy === "photos" ? "Opening your photos…" : "Choose photos"}</strong>
        <span className="muted text-sm">Front, back, screen on, and any marks. Up to 8.</span>
        <input type="file" accept="image/*" multiple className="sr-only" disabled={!!busy || photos.length >= 8} onChange={(e) => { void pick(e.target.files); e.target.value = ""; }} />
      </label>
      {photos.length > 0 && <ul className="grid grid-cols-4 gap-2">{photos.map((x, i) => (
        <li key={x.url} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
          <img src={x.url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
          {i === 0 ? <span className="absolute bottom-1 left-1 rounded-md bg-black/75 px-1.5 text-xs font-semibold text-white">Main</span>
            : <button type="button" className="absolute bottom-1 left-1 min-h-7 rounded-md bg-black/75 px-1.5 text-xs font-semibold text-white" onClick={() => setPhotos((l) => [l[i], ...l.filter((_, j) => j !== i)])}>Make main</button>}
          <button type="button" aria-label={`Remove photo ${i + 1}`} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/75 text-white" onClick={() => { URL.revokeObjectURL(x.url); setPhotos((l) => l.filter((_, j) => j !== i)); }}><X size={16} /></button>
        </li>))}</ul>}
      <Field label="What is it?"><input className="input" value={title} maxLength={120} placeholder="iPhone 15 Pro 256GB" onChange={(e) => setTitle(e.target.value)} /></Field>
      {twin && <p className="rounded-xl bg-[var(--warning-soft)] p-3 text-sm font-semibold text-[var(--warning)]">You already have one with this name. Add it only if this is a second one.</p>}
      <div className="grid gap-2">
        <Field label="Tell us about it"><textarea className="input" rows={3} value={said} maxLength={800} placeholder="Paid 200, sell for 320, battery 91%, unlocked, small scratch on the back" onChange={(e) => hear(e.target.value)} /></Field>
        <div className="flex flex-wrap items-center gap-3">
          {canTalk && <button type="button" aria-pressed={live} className={`btn-ghost btn-sm ${live ? "!border-[var(--danger)] !text-[var(--danger)]" : ""}`} onClick={talk}><Mic size={17} />{live ? "Stop" : "Talk"}</button>}
          <span role="status" className="muted min-w-0 flex-1 text-sm">{heard || (canTalk ? "" : "To talk, use the microphone on your keyboard.")}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="You paid (private)"><input className="input" inputMode="decimal" placeholder="$" value={cost} onChange={(e) => { setCost(e.target.value); setTyped((t) => ({ ...t, cost: !!e.target.value })); }} /></Field>
        <Field label="Your price"><input className="input" inputMode="decimal" placeholder="$" value={price} onChange={(e) => { setPrice(e.target.value); setTyped((t) => ({ ...t, price: !!e.target.value })); }} /></Field>
      </div>
      {!!c && !!p && <p className="font-semibold">{p > c ? `Profit: ${usd(p - c)}` : "This price is not above what you paid."}</p>}
      <Field label="Condition"><select className="input" value={condition} onChange={(e) => setCondition(e.target.value)}>{["Like New", "Good", "Fair", "Defective / parts"].map((x) => <option key={x}>{x}</option>)}</select></Field>
      {title.trim().length > 2 && <Field label="Text buyers will read"><textarea className="input" rows={4} value={text ?? written} maxLength={2000} onChange={(e) => setText(e.target.value)} /></Field>}
      <Problem>{error}</Problem>
      <div className="sticky -bottom-5 -mx-1 flex flex-wrap gap-2 bg-[var(--surface)] px-1 py-3 sm:-bottom-6">
        <button className="btn flex-1" disabled={!!busy} onClick={() => void save(true)}>{busy === "save" ? "Saving…" : "Put it on the website"}</button>
        <button className="btn-ghost" disabled={!!busy} onClick={() => void save(false)}>Save for later</button>
      </div>
    </Modal>
  );
}
