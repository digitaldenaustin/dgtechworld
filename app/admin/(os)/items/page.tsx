"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Ready, Thumb, usd, useDesk } from "@/components/desk/Desk";
import { EditItem, PriceItem, SoldItem } from "@/components/desk/ItemDialogs";
import { PostItem } from "@/components/desk/PostItem";
import { channelName, isLive, isPosted, isSold, PLACES, saleOf, sellItem } from "@/lib/desk";
import { productAging } from "@/lib/calc";
import { dollarsToCents } from "@/lib/store";
import type { Product } from "@/lib/types";

const TABS = [["live", "For sale"], ["draft", "Not posted"], ["sold", "Sold"]] as const;
type Tab = (typeof TABS)[number][0];
const test: Record<Tab, (p: Product) => boolean> = { live: isLive, draft: (p) => !p.isPublished && !isSold(p), sold: isSold };
export default function ItemsPage() {
  return <Ready><Items /></Ready>;
}
function Items() {
  const { desk, add, reload, say } = useDesk();
  const [tab, setTab] = useState<Tab>("live"), [find, setFind] = useState(""), [busy, setBusy] = useState(""), [open, setOpen] = useState<{ kind: "post" | "price" | "edit" | "sold"; p: Product } | null>(null);
  useEffect(() => { const go = () => { const h = location.hash.slice(1); if (TABS.some(([k]) => k === h)) setTab(h as Tab); }; go(); addEventListener("hashchange", go); return () => removeEventListener("hashchange", go); }, []);
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const list = desk.products.filter(test[tab]).filter((p) => words.every((w) => `${p.title} ${p.brand} ${p.category}`.toLowerCase().includes(w)));
  const sell = async (p: Product) => {
    if (busy) return;
    const cents = dollarsToCents(p.price);
    if (!cents) return say("Add a price first.");
    setBusy(p.id);
    const e = await sellItem(p, cents);
    await reload();
    setBusy("");
    if (e) return say(e);
    setOpen({ kind: "sold", p });
  };
  const close = () => setOpen(null);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold tracking-tight">Items</h1><button className="btn max-md:w-full" onClick={add}><Plus size={18} />Add item</button></div>
      <div className="flex flex-wrap gap-2">{TABS.map(([k, n]) => <button key={k} aria-pressed={tab === k} className={`min-h-11 rounded-full border px-4 font-semibold ${tab === k ? "border-transparent bg-[var(--text)] text-[var(--bg)]" : "border-[var(--line-strong)]"}`} onClick={() => { setTab(k); history.replaceState(null, "", "#" + k); }}>{n} {desk.products.filter(test[k]).length}</button>)}</div>
      {desk.products.length > 8 && <input type="search" className="input" aria-label="Find an item" placeholder="Find an item" value={find} onChange={(e) => setFind(e.target.value)} />}
      {!list.length && <p className="card p-5">{find ? "No item matches that." : tab === "live" ? "Nothing is for sale yet. Add your first item." : tab === "draft" ? "Everything you have is posted." : "Your sales show up here."}</p>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((p) => {
        const sale = saleOf(desk, p), on = PLACES.filter((c) => isPosted(desk, p, c)).map((c) => channelName(c).replace(" post", "")), days = productAging(p).days, price = dollarsToCents(sale ? sale.salePrice : p.price);
        return (
          <li key={p.id} className="card flex flex-col overflow-hidden">
            <Thumb src={p.images[0]} name={p.title} className="aspect-[4/3] w-full" />
            <div className="grid flex-1 content-start gap-3 p-4">
              <h2 className="font-bold leading-snug [overflow-wrap:anywhere]">{p.title}</h2>
              <div className="flex items-center justify-between gap-2"><b className="text-2xl tracking-tight">{price ? usd(price) : "No price"}</b>{!isSold(p) && <button className="btn-ghost btn-sm" onClick={() => setOpen({ kind: "price", p })} aria-label={`Change price of ${p.title}`}>Change</button>}</div>
              <p className="muted text-sm">{isSold(p) ? (sale ? (p.costVerified ? `Profit ${usd(dollarsToCents(sale.salePrice - sale.costBasis)!)}` : "Confirm the cost on Home") : "Sale price missing") : isLive(p) ? `On your website${on.length ? ", " + on.join(", ") : ""}${days ? ` · ${days} day${days > 1 ? "s" : ""}` : ""}` : "Only you can see this"}</p>
              {isSold(p) ? sale && <button className="btn-ghost" onClick={() => setOpen({ kind: "sold", p })}>See the sale</button> : <>
                <button className={on.length === PLACES.length ? "btn-ghost" : "btn"} onClick={() => setOpen({ kind: "post", p })}>{isLive(p) ? "Post everywhere" : "Put it up for sale"}</button>
                <div className="grid grid-cols-2 gap-2"><button className="btn-ghost" onClick={() => setOpen({ kind: "edit", p })}>Edit</button><button className="btn-ghost" disabled={!!busy} onClick={() => void sell(p)}>{busy === p.id ? "Saving…" : "Sold"}</button></div></>}
            </div>
          </li>);
      })}</ul>
      {open?.kind === "post" && <PostItem p={open.p} close={close} />}
      {open?.kind === "price" && <PriceItem p={open.p} close={close} />}
      {open?.kind === "edit" && <EditItem p={open.p} close={close} />}
      {open?.kind === "sold" && <SoldItem p={open.p} wasLive={isLive(open.p)} close={close} />}
    </div>
  );
}
