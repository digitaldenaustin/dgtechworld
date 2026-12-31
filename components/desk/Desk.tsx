"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { EMPTY, loadDesk, type Desk } from "@/lib/desk";
import { AddItem } from "./AddItem";

type Ctx = { desk: Desk; state: "loading" | "ready" | "error"; reload: () => Promise<void>; say: (t: string) => void; add: () => void };
const DeskContext = createContext<Ctx | null>(null);
export const useDesk = () => useContext(DeskContext)!;

/** One copy of the records for every admin page. Refreshes when you come back
 *  to the tab, so two people working at once see each other's changes. */
export function DeskProvider({ children }: { children: React.ReactNode }) {
  const [desk, setDesk] = useState<Desk>(EMPTY);
  const [state, setState] = useState<Ctx["state"]>("loading");
  const [toast, setToast] = useState("");
  const [adding, setAdding] = useState(false);
  const loaded = useRef(0), turn = useRef(0);
  const path = usePathname();
  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const next = await loadDesk();
      if (mine !== turn.current) return; // a newer refresh is on its way
      loaded.current = Date.now();
      setDesk(next);
      setState("ready");
    } catch {
      if (mine === turn.current) setState((s) => (s === "ready" ? s : "error"));
    }
  }, []);
  useEffect(() => { void (async () => { await reload(); })(); }, [reload]);
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible" && loaded.current && Date.now() - loaded.current > 15_000) void reload(); };
    back(); // also after moving to another page
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => { document.removeEventListener("visibilitychange", back); window.removeEventListener("focus", back); };
  }, [reload, path]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 4500); return () => clearTimeout(t); }, [toast]);
  const value = useMemo<Ctx>(() => ({ desk, state, reload, say: setToast, add: () => setAdding(true) }), [desk, state, reload]);
  return (
    <DeskContext.Provider value={value}>
      {children}
      {adding && <AddItem close={() => setAdding(false)} />}
      <div role="status" className={`pointer-events-none fixed inset-x-4 bottom-24 z-[70] mx-auto w-fit max-w-md rounded-xl bg-[var(--text)] px-4 py-3 text-center font-semibold text-[var(--bg)] shadow-lg transition-opacity md:bottom-8 ${toast ? "opacity-100" : "opacity-0"}`}>{toast}</div>
    </DeskContext.Provider>
  );
}

export function Modal({ title, close, busy, children }: { title: string; close: () => void; busy?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); if (!busy) close(); }}
      className="m-auto max-h-[92dvh] w-[min(620px,calc(100%-24px))] overflow-y-auto rounded-[22px] bg-[var(--surface)] p-5 text-[var(--text)] shadow-2xl backdrop:bg-black/60 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" disabled={busy} onClick={close}><X size={22} /></button>
      </div>
      <div className="grid gap-4">{children}</div>
    </dialog>
  );
}
/** Loading and failure states shared by the pages. */
export function Ready({ children }: { children: React.ReactNode }) {
  const { state, reload } = useDesk();
  if (state === "loading") return <p className="muted" role="status">Loading your records…</p>;
  if (state === "error") return (
    <div className="card grid max-w-md gap-3 p-5" role="alert">
      <p className="font-bold">Your records didn’t load.</p>
      <button className="btn" onClick={() => void reload()}>Try again</button>
    </div>);
  return <>{children}</>;
}
export const usd = (cents: number) => (cents < 0 ? "-$" : "$") + (Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });
export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="grid gap-1.5"><span className="label">{label}</span>{children}</label>;
export const Problem = ({ children }: { children: React.ReactNode }) => (children ? <p role="alert" className="font-semibold text-[var(--danger)]">{children}</p> : null);
export function Thumb({ src, name, className = "h-14 w-14 rounded-xl" }: { src?: string; name: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- private photos use short-lived signed links
  return src ? <img src={src} alt="" className={`${className} shrink-0 bg-[var(--surface-2)] object-cover`} />
    : <span aria-hidden className={`${className} grid shrink-0 place-items-center bg-[var(--surface-2)] text-xl font-bold text-[var(--text-3)]`}>{name[0]}</span>;
}
