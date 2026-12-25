"use client";

import Link from "next/link";

import { useLang } from "./Language";

export function BuyingNow() {
  const es = useLang().lang === "es";
  return (
    <section className="card p-5 grid gap-3">
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <h2 className="text-xl font-bold">
          {es ? "Vende tu equipo por efectivo" : "Sell your tech for cash"}
        </h2>
        <Link className="btn" href="/sell">
          {es ? "Solicitar oferta" : "Get a cash offer"} →
        </Link>
      </div>
      <p className="muted text-sm">
        {es
          ? "Selecciona el modelo y describe su estado. Pago tras inspección."
          : "Choose a device and tell us its condition. Cash after inspection."}
      </p>
      <div className="flex flex-wrap gap-4 text-sm underline">
        {["iphone", "macbook", "ps5", "samsung", "gaming-laptop"].map(
          (s, i) => (
            <Link key={s} href={"/sell/" + s + "-austin"}>
              {["iPhone", "MacBook", "PS5", "Samsung", "Gaming laptops"][i]}
            </Link>
          ),
        )}
      </div>
    </section>
  );
}
