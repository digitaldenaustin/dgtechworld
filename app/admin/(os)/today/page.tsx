"use client";
import { useMemo, useState } from "react";
import { TripCheck } from "@/components/TripCheck";
import { matchRequests } from "@/lib/phase4";
import {austinDate,demandRanking,ledger} from "@/lib/operations";
import Link from "next/link";
import { useAdminData, uid, syncDeal, syncPrefs, captureDraft, syncSale } from "@/lib/store";
import { money } from "@/lib/calc";
import { extractDeal, evaluateExtracted, todaySummary, buildNotifications,
  inventoryIssues, generateCopy, aiReadiness, SCREENSHOT_NOTE,
  provenanceLabel, type NotificationPrefs } from "@/lib/phase6";

const Section = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <section className="card p-5"><h2 className="text-lg font-bold tracking-tight">{t}</h2>
  <div className="mt-3 grid gap-3">{children}</div></section>);
const num = (v: string) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

export default function TodayPage() {
  const { data, update, ready, source,error } = useAdminData();
  const [msg, setMsg] = useState("");
  const [paste, setPaste] = useState("");
  const [shot, setShot] = useState("");
  const [quick, setQuick] = useState({ title: "", price: "", cost: "" });
  const input = useMemo(() => ({ products: data.products, deals: data.deals,
    sales: data.sales, inquiries: data.inquiries, listings: data.listings,
    comps: data.comps }), [data]);
  const t = useMemo(() => todaySummary(input), [input]);
  const notes = useMemo(() => buildNotifications(input, data.prefs), [input, data.prefs]);
  const issues = useMemo(() => inventoryIssues(data.products), [data.products]);
  const extracted = useMemo(() => paste.trim() ? extractDeal(paste) : null, [paste]);
  const evaluated = useMemo(() => extracted
    ? evaluateExtracted(extracted, data.comps) : null, [extracted, data.comps]);
  if (!ready) return <p className="muted">Loading…</p>;
  if(error)return <p role="alert">Incomplete data. Refresh before reviewing deals.</p>;
  const books=ledger(data);
  const today=austinDate();
  const daily=books.period(today);
  const ranking=demandRanking(data.requests,data.deals);
  const demand=matchRequests(data.requests,data.products);
  const ai = aiReadiness({});

  const captureDeal = async () => {
    if (!extracted || !evaluated) return;
    const deal = { ...evaluated.deal, id: uid(),
      notes: shot ? `Screenshot evidence: ${shot}` : undefined };
    update({ ...data, deals: [deal, ...data.deals] });
    const r = await syncDeal(deal);
    setMsg(r.error ? `Saved locally; sync: ${r.error}`
      : `Deal captured: ${deal.title} — ${evaluated.evaluation.verdict}, max buy ${evaluated.evaluation.maxBuyPrice != null ? money(Math.max(0, evaluated.evaluation.maxBuyPrice)) : "needs resale data"}.`);
    setPaste(""); setShot("");
  };
  const setPref = async (patch: Partial<NotificationPrefs>) => {
    const prefs = { ...data.prefs, ...patch };
    update({ ...data, prefs });
    const r = await syncPrefs(data.prefsId ?? uid(), prefs);
    if (r.id && r.id !== data.prefsId) update({ ...data, prefs, prefsId: r.id });
    setMsg(r.error ? `Prefs saved locally; sync: ${r.error} (migration 012 may need applying)`
      : "Notification preferences saved (in-app only, nothing sent externally).");
  };
  const quickPurchase = async () => {
    if (!quick.title.trim()) { setMsg("Title needed."); return; }
    if(!quick.cost.trim()||!Number.isFinite(Number(quick.cost))||Number(quick.cost)<0){
      setMsg("Enter your purchase cost or use Add product for an unverified draft.");return;
    }
    const p = { id: uid(), purchaseDate:austinDate(),slug: quick.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)+"-"+uid().slice(0,6),
      title: quick.title, shortTitle: quick.title, category: "Other", brand: "",
      condition: "Good" as const, status: "testing" as const, isPublished: false,
      summary: "", highlights: [], included: [], notes: [], images: [],
      purchaseCost: quick.cost ? num(quick.cost) : null,
      costVerified: !!quick.cost, availabilityVerified: false,
      price: quick.price ? num(quick.price) : null };
    const purchase = { id: uid(), productId: p.id, productTitle: p.title,
      date: austinDate(), cost: num(quick.cost),
      source: "quick capture" };
    const saved=await captureDraft(p,purchase);
    if("error" in saved){setMsg(saved.error??"Draft not confirmed.");return;}
    update({...data,products:[saved.product,...data.products],purchases:[saved.purchase,...data.purchases]});
    setMsg("Purchase captured as testing draft — add photos/testing in Inventory.");
    setQuick({ title: "", price: "", cost: "" });
  };
  const quickSale = async () => {
    const title=quick.title.trim().toLowerCase();
    const candidates=data.products.filter(x=>x.title.trim().toLowerCase()===title &&
      !x.isTestData && !["sold","archived"].includes(x.status));
    if(!title||candidates.length!==1||!(num(quick.price)>0)){
      setMsg("Enter a unique exact title and positive price, or select the item in Inventory.");return;
    }
    const p=candidates[0];
    if(!confirm("Record sale of "+p.title+" for $"+num(quick.price).toFixed(2)+" and remove it from the storefront?"))return;
    const sale = { id: uid(), productId: p.id, productTitle: p.title,
      saleDate: austinDate(), platform: "local",
      salePrice: num(quick.price), fees: 0, shippingCost: 0, packagingCost: 0,
      otherExpenses: 0, costBasis: (p.purchaseCost??0)+(p.repairCost??0)+(p.transportCost??0)+(p.accessoriesCost??0)+(p.advertisingCost??0) };
    const sold = { ...p, status: "sold" as const, isPublished: false,
      soldDate: sale.saleDate };
    const r = await syncSale(sale, sold);
    if(r.error){setMsg("Sale unconfirmed. Refresh before retrying. "+r.error);return;}
    update({ ...data, sales: [{...sale,id:r.id??sale.id}, ...data.sales],
      products: data.products.map(x => x.id === p.id ? sold : x) });
    setMsg("Sale recorded. Close external listings manually.");
    setQuick({ title: "", price: "", cost: "" });
  };

  return <div className="grid gap-4">
    <Link className="btn w-fit" href="/admin/review">Review a deal →</Link>
    <div><h1 className="text-2xl font-bold tracking-tight">Today — daily command center</h1>
    <p className="muted text-sm">Rule-based assistance (not AI) · Source: {source} ·
    No auto-messaging, purchasing, scraping, or price changes.</p>
    {msg && <p className="text-sm font-medium mt-2">{msg}</p>}</div>

    <div className="grid gap-3 sm:grid-cols-4">
      {[["Today sales", `${t.todaySales.length}`],
        [daily.excluded?"Partial net":"Today net", money(daily.net)],
        ["Capital tied up", money(t.capitalTied)],
        ["Pending inquiries", `${t.pendingInquiries.length}`]].map(([k, v]) =>
        <div key={k} className="card p-4"><p className="muted text-sm">{k}</p>
        <p className="text-2xl font-bold">{v}</p></div>)}
    </div>

    <Link href="/admin/marketing#wanted" className="card p-4 font-semibold">
      {demand.length} open device requests · {demand.filter(m=>m.notifyReady).length} possible matches with consent → Review
    </Link>
    {daily.excluded>0&&<p>{daily.excluded} sale(s) excluded from profit pending cost review.</p>}
    {ranking.length>0&&<Section t="What buyers are looking for">
      <p className="muted text-sm">Open requests with contact consent. Budgets are ceilings. Check specifications and availability before buying.</p>
      {ranking.slice(0,6).map(row=><div className="break-words border-t pt-2" key={row.name}>
        <strong>{row.name}</strong> · {row.count} contact(s) {row.budget!=null&&<>· highest budget {money(row.budget)}</>}
        {row.candidates.slice(0,3).map(d=><Link key={d.id} href="/admin/sourcing" className="block py-2 text-[var(--brand)]">{d.title} · asking {money(d.askingPrice)} → Review</Link>)}
      </div>)}
    </Section>}
    <TripCheck/>
    <Section t="Recommended actions today">
      <ol className="list-decimal pl-5 grid gap-1 text-sm">
        {t.actions.map(a => <li key={a}>{a}</li>)}</ol>
    </Section>

    <Section t="Quick capture (mobile — minimal typing)">
      <textarea className="input" rows={3} value={paste} onChange={e => setPaste(e.target.value)}
        placeholder={"Paste listing text or shared URL:\niPhone 15 Pro 256GB like new $450 Austin https://…"} />
      <label className="text-sm muted">Screenshot evidence (optional, no OCR)
        <input className="input mt-1" type="file" accept="image/*" capture="environment"
          onChange={e => setShot(e.target.files?.[0]?.name ?? "")} /></label>
      {shot && <p className="muted text-sm">{SCREENSHOT_NOTE} ({shot})</p>}
      {extracted && evaluated && <div className="text-sm grid gap-1">
        <p><strong>{extracted.title}</strong> · {extracted.platform} · {extracted.category}
          · confidence {extracted.confidence}</p>
        <p>Asking {extracted.askingPrice != null ? money(extracted.askingPrice) : "—"}
          ({provenanceLabel(extracted.provenance.askingPrice)})
          {extracted.storage && <> · {extracted.storage}</>}
          {extracted.condition && <> · {extracted.condition}</>}
          {extracted.location && <> · {extracted.location}</>}</p>
        <p>Verdict <strong>{evaluated.evaluation.verdict}</strong>
          {evaluated.evaluation.maxBuyPrice != null &&
            <> · max buy {money(Math.max(0, evaluated.evaluation.maxBuyPrice))}</>}
          · resale {provenanceLabel(evaluated.resaleProvenance)}</p>
        <p className="muted">{evaluated.note}</p>
        <button className="btn btn-sm w-fit" onClick={captureDeal}>Capture deal</button>
      </div>}
      <div className="grid gap-2 sm:grid-cols-3">
        <input className="input" placeholder="Product title" value={quick.title}
          onChange={e => setQuick({ ...quick, title: e.target.value })} />
        <input className="input" placeholder="Price $" inputMode="numeric" value={quick.price}
          onChange={e => setQuick({ ...quick, price: e.target.value })} />
        <input className="input" placeholder="Cost $ (purchase)" inputMode="numeric" value={quick.cost}
          onChange={e => setQuick({ ...quick, cost: e.target.value })} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={quickPurchase}>Record purchase</button>
        <button className="btn-ghost btn-sm" onClick={quickSale}>Record sale</button>
        <Link className="btn-ghost btn-sm" href="/admin/inventory#quick-add">Add photos / product</Link>
        <Link className="btn-ghost btn-sm" href="/admin/inventory#listing-generator">Generate listing</Link>
      </div>
    </Section>

    <Section t="Best potential deals">
      {t.bestDeals.length === 0 ? <p className="muted text-sm">No open deals — capture one above or in Sourcing.</p>
      : <ul className="grid gap-2 text-sm">{t.bestDeals.map(({ deal, score, evaluation }) =>
        <li key={deal.id}><strong>{deal.title}</strong> · {money(deal.askingPrice)} · {deal.platform}
          {score != null && <span className="chip ml-2">score {score}</span>}
          <span className="chip ml-1">{evaluation.verdict}</span>
          {evaluation.maxBuyPrice != null && <> · max buy {money(Math.max(0, evaluation.maxBuyPrice))}</>}
          {deal.url && <> · <a className="underline" href={deal.url} target="_blank" rel="noreferrer">listing</a></>}
        </li>)}</ul>}
    </Section>

    <div className="grid gap-4 md:grid-cols-2">
      <Section t="Needs testing / photos">
        <p className="text-sm">Testing: {t.needsTesting.length
          ? t.needsTesting.map(p => p.title).join(", ") : "none"}</p>
        <p className="text-sm">Photos: {t.needsPhotos.length
          ? t.needsPhotos.map(p => p.title).join(", ") : "none"}</p>
        <p className="text-sm">Ready to list: {t.readyToList.length
          ? t.readyToList.map(p => p.title).join(", ") : "none"}</p>
      </Section>
      <Section t="Price review (advisory only)">
        {t.priceReview.length === 0 ? <p className="muted text-sm">No price reviews due.</p>
        : <ul className="grid gap-1 text-sm">{t.priceReview.map(({ product, rec }) =>
          <li key={product.id}><strong>{product.title}</strong> — {rec.reason}</li>)}</ul>}
        <p className="muted text-sm">Prices never change without your approval.</p>
      </Section>
    </div>

    <Section t="Inventory intelligence (missing info / duplicates / generated copy)">
      {issues.length === 0 ? <p className="muted text-sm">No missing info or duplicates detected.</p>
      : <ul className="grid gap-2 text-sm">{issues.slice(0, 12).map(({ product, missing, duplicates }) =>
        <li key={product.id}><strong>{product.title}</strong>
          {missing.length > 0 && <> · missing: {missing.join(", ")}</>}
          {duplicates.map(d => <span key={d} className="chip chip-warning ml-2">{d}</span>)}
          <details className="mt-1"><summary className="muted">Generated title/description + EN/ES listing (rule-based, review before use)</summary>
            {(() => { const c = generateCopy(product); return <div className="grid gap-2 mt-2">
              <p><strong>{c.title}</strong> · {provenanceLabel(c.provenance)}</p>
              <p className="muted">{c.description}</p>
              <textarea className="input" rows={6} readOnly value={c.listingEn} aria-label="English listing" />
              <textarea className="input" rows={6} readOnly value={c.listingEs} aria-label="Spanish listing" />
            </div>; })()}
          </details>
        </li>)}</ul>}
    </Section>

    <Section t="Notifications (in-app only)">
      {notes.length === 0 ? <p className="muted text-sm">No notifications.</p>
      : <ul className="grid gap-2 text-sm">{notes.map(n =>
        <li key={n.id}><span className={`chip ${n.severity === "urgent" ? "chip-warning" : ""}`}>{n.kind}</span>
          {" "}<strong>{n.title}</strong> — {n.detail}</li>)}</ul>}
      <div className="flex flex-wrap gap-3 text-sm">
        {([["aging", "Aging"], ["followUp", "Follow-ups"], ["missingCost", "Missing cost"],
          ["dailySummary", "Daily summary"], ["weeklyReport", "Weekly report"],
          ["priceDrops", "Price drops"]] as const).map(([k, label]) =>
          <label key={k} className="flex items-center gap-1">
            <input type="checkbox" checked={data.prefs[k]}
              onChange={e => setPref({ [k]: e.target.checked })} />{label}</label>)}
        <select className="input w-fit" value={data.prefs.frequency}
          onChange={e => setPref({ frequency: e.target.value as NotificationPrefs["frequency"] })}>
          <option value="daily">Daily</option><option value="weekly">Weekly</option>
          <option value="off">Off</option></select>
      </div>
      <p className="muted text-sm">Nothing is emailed/messaged externally.</p>
    </Section>

    <Section t="Optional AI integration">
      <p className="text-sm"><strong>{ai.enabled ? "Configured" : "Disabled"}</strong> — {ai.note}</p>
      <p className="muted text-sm">Marketplace Monitor: manual alert import only unless
      official support is verified (gates in Sourcing). All extracted/generated
      values are labeled estimated/manual/verified/live.</p>
    </Section>
  </div>;
}
