import type { Metadata } from "next";
import { InstantQuote } from "@/components/InstantQuote";
import { SellerFaq } from "@/components/IPhonePrices";
import { StorefrontShell } from "@/components/StorefrontShell";
import { T } from "@/components/Language";
import type { StringKey } from "@/lib/i18n";
export const metadata: Metadata = {
  title: "Sell Your Device for Cash in Austin",
  description: "See what your iPhone is worth in a minute, or ask for an offer on a PS5, MacBook, Samsung, camera or other electronics. Serving Austin and surrounding communities within 60 miles, including Cedar Park, Hutto, Bastrop, Temple and Dripping Springs. Cash in person.",
  alternates: { canonical: "/sell" } };
const STEPS: { title: StringKey; body: StringKey }[] = [
  { title: "step1", body: "step1Body" },
  { title: "step2", body: "step2Body" },
  { title: "step3", body: "step3Body" },
];
export default function SellPage() {
  return (<StorefrontShell><div className="container py-8 md:py-12">
    <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl"><T k="sellHeading" /></h1>
    <p className="muted mt-3 text-[17px] leading-7"><T k="sellIntro" /></p>
    <InstantQuote />
    <div className="mt-12 grid gap-5 sm:grid-cols-3">
      {STEPS.map(({ title, body }) => (
        <div key={title} className="border-t-[3px] border-[#101828] pt-3.5">
          <h2 className="text-[17px] font-bold"><T k={title} /></h2>
          <p className="muted mt-1"><T k={body} /></p>
        </div>))}
    </div>
    <SellerFaq />
  </div></StorefrontShell>);
}
