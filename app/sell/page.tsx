import type { Metadata } from "next";
import { Camera, ClipboardCheck, Banknote } from "lucide-react";
import { SellForm } from "@/components/SellForm";
import { StorefrontShell } from "@/components/StorefrontShell";
export const metadata: Metadata = {
  title: "Sell Your Device — Serving Austin and Surrounding Communities",
  description: "Sell your iPhone, PS5, MacBook, camera or electronics locally. Serving Austin and surrounding communities within 60 miles, including Cedar Park, Hutto, Bastrop, Temple and Dripping Springs. Send model, condition, photos and asking price for a straightforward local offer.",
  alternates: { canonical: "/sell" } };
const STEPS = [
  { Icon: Camera, title: "Send the details", body: "Model, condition, photos and your asking price." },
  { Icon: ClipboardCheck, title: "Get a local offer", body: "We reply if it fits what we're buying." },
  { Icon: Banknote, title: "Meet and get paid", body: "Austin-area meetup arranged with you, inspection first, then cash in hand." },
];
function SellContent() {
  return (<div className="container py-10 md:py-14">
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Sell Your Tech</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">
        Send the details. Get a local response.</h1>
      <p className="muted mt-4 text-lg leading-8">
        We buy electronics locally, serving Austin and surrounding communities
        within 60 miles. Cash offers after inspection — no shipping, no complicated
        trade-in process. The exact meetup location is shared once arranged.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {STEPS.map(({ Icon, title, body }, i) => (
          <div key={title} className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon size={20} strokeWidth={2} /></span>
            <h2 className="mt-3.5 font-semibold tracking-tight">{i + 1}. {title}</h2>
            <p className="muted mt-1 text-sm leading-6">{body}</p>
          </div>))}
      </div>
      <SellForm />
    </div></div>);
}

export default function SellPage() {
  return (<StorefrontShell><SellContent /></StorefrontShell>);
}
