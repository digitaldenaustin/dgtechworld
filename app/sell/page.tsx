import type { Metadata } from "next";
import { SellForm } from "@/components/SellForm";
export const metadata: Metadata = {
  title: "Sell Your Device in North Austin",
  description: "Sell your iPhone, PS5, MacBook, camera or electronics locally in North Austin. Send model, condition, photos and asking price for a straightforward local offer.",
  alternates: { canonical: "/sell" } };
export default function SellPage() {
  return (<div className="container py-14"><div className="mx-auto max-w-3xl">
    <div className="text-sm font-black uppercase tracking-widest text-blue-600">Sell your device</div>
    <h1 className="mt-3 text-5xl font-black">Send the details. Get a local response.</h1>
    <p className="mt-5 text-lg leading-8 text-slate-600">
      We buy tested electronics locally in North Austin, Pflugerville and Round Rock.
      Cash offers after inspection — no shipping, no complicated trade-in process.</p>
    <SellForm/>
  </div></div>);
}
