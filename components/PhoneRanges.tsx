import Link from "next/link";
import { usd, type Range } from "@/lib/selling";
export function PhoneRanges({ ranges }: { ranges: Range[] }) {
  return (
    <section className="min-w-0">
      <p className="eyebrow">DigitalDen · Price guide</p>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2">
        iPhone pricing
      </h1>
      <p className="my-3 muted">
        Estimated selling prices. Check inventory for current availability.
      </p>
      <div className="grid gap-3">
        {ranges.map((p) => {
          const q = "?category=Phones&search=" + encodeURIComponent(p.model);
          return (
            <article
              key={p.model}
              className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <h2 className="font-semibold text-lg">{p.model}</h2>
                <p className="text-2xl tracking-tight font-bold tabular-nums text-[var(--brand)]">
                  {usd(p.minimum_cents)}–{usd(p.maximum_cents)}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap max-sm:w-full">
                <Link
                  className="btn max-sm:w-full"
                  prefetch={false}
                  href={"/request-device" + q}
                >
                  Enquire Now
                </Link>
                <Link
                  className="btn-ghost max-sm:w-full"
                  prefetch={false}
                  href={"/inventory" + q}
                >
                  View Available Inventory
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      <p className="my-6">
        Looking for another iPhone model?{" "}
        <Link
          className="underline"
          href="/request-device?category=Phones&search=iPhone"
        >
          Contact us for pricing and availability.
        </Link>
      </p>
      <p className="muted text-sm leading-6">
        Prices vary depending on storage capacity, cosmetic condition, battery
        health and availability. Contact us for exact pricing. All listed prices
        are for fully functional, unlocked devices unless otherwise specified.
      </p>
    </section>
  );
}
