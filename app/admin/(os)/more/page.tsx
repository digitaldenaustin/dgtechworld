import Link from "next/link";
const MAIN = [["/admin/traffic", "Traffic", "Who visits, where from and what they do"], ["/admin/prices", "Quote prices", "What the website offers sellers"], ["/admin/waitlist", "Waitlist", "Buyers waiting for a device"]];
const OLD = [["overview", "Old dashboard"], ["today", "Today"], ["inventory", "Full inventory"], ["sales", "Sales and purchases"], ["expenses", "Expenses"], ["customers", "Customers"], ["ads", "Advertising"], ["tools", "Tools"], ["marketing", "Marketing"], ["distribution", "Cross-posting"], ["agents", "Agents"], ["pricing", "Trade-in catalog"], ["buyback", "Buyback"], ["sourcing", "Sourcing"]];
export default function MorePage() {
  return (
    <div className="grid max-w-2xl gap-6">
      <h1 className="text-3xl font-bold tracking-tight">More</h1>
      <nav aria-label="More pages" className="grid gap-3">{MAIN.map(([h, n, d]) => <Link key={h} href={h} className="card grid p-4"><b className="text-lg">{n}</b><span className="muted text-sm">{d}</span></Link>)}</nav>
      <section><h2 className="text-lg font-bold">Older tools</h2><p className="muted text-sm">Everything from before is still here.</p>
        <nav aria-label="Older tools" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{OLD.map(([h, n]) => <Link key={h} href={`/admin/${h}`} className="btn-ghost">{n}</Link>)}</nav></section>
      <Link href="/" className="btn-ghost w-fit">Open the website</Link>
    </div>
  );
}
