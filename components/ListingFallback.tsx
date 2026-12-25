"use client";

import Link from "next/link";
import { useLang } from "./Language";

export function ListingFallback({ offline = false }: { offline?: boolean }) {
  const es = useLang().lang === "es";
  return (
    <section className="container py-12 md:py-20">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-3xl font-bold tracking-tight">
          {offline
            ? es ? "No pudimos cargar el inventario" : "Inventory could not load"
            : es ? "Este artículo ya no está disponible" : "This listing is unavailable"}
        </h1>
        <p className="muted mt-4">
          {offline
            ? es ? "Inténtalo de nuevo para consultar la disponibilidad." : "Try again to check availability."
            : es ? "Consulta el inventario actual o dinos qué modelo buscas y tu presupuesto."
                 : "Browse what’s available or tell us which model you want and your budget."}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {offline
            ? <button className="btn" onClick={() => window.location.reload()}>{es ? "Reintentar" : "Try again"}</button>
            : <Link className="btn" href="/inventory">{es ? "Ver inventario" : "Browse inventory"}</Link>}
          <Link className="btn-ghost" href="/request-device">{es ? "Solicitar un equipo" : "Request a device"}</Link>
        </div>
      </div>
    </section>
  );
}
