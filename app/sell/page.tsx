import type { Metadata } from "next";
import { Camera, ClipboardCheck, Banknote } from "lucide-react";
import { TradeWizard } from "@/components/TradeWizard";
import { InstantQuote } from "@/components/InstantQuote";
import { StorefrontShell } from "@/components/StorefrontShell";
import { T } from "@/components/Language";
import type { StringKey } from "@/lib/i18n";
export const metadata: Metadata = {
  title: "Sell Your Device — Serving Austin and Surrounding Communities",
  description: "Sell your iPhone, PS5, MacBook, camera or electronics locally. Serving Austin and surrounding communities within 60 miles, including Cedar Park, Hutto, Bastrop, Temple and Dripping Springs. Send model, condition and photos for a straightforward local offer.",
  alternates: { canonical: "/sell" } };
const STEPS: {Icon:typeof Camera; title:StringKey; body:StringKey}[] = [
  { Icon: Camera, title: "step1", body: "step1Body" },
  { Icon: ClipboardCheck, title: "step2", body: "step2Body" },
  { Icon: Banknote, title: "step3", body: "step3Body" },
];
function SellContent() {
  return (<div className="container py-10 md:py-14">
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow"><T k="sellEyebrow"/></p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">
        <T k="sellHeading"/></h1>
      <p className="muted mt-4 text-lg leading-8"><T k="sellIntro"/></p>
      <InstantQuote />
      <TradeWizard />
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {STEPS.map(({ Icon, title, body }, i) => (
          <div key={title} className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon size={20} strokeWidth={2} /></span>
            <h2 className="mt-3.5 font-semibold tracking-tight">{i + 1}. <T k={title}/></h2>
            <p className="muted mt-1 text-sm leading-6"><T k={body}/></p>
          </div>))}
      </div>

    </div></div>);
}

export default function SellPage() {
  return (<StorefrontShell><SellContent /></StorefrontShell>);
}
