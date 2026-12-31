import { markets } from "@/lib/sellMarkets";
import { StorefrontShell } from "@/components/StorefrontShell";
import { InstantQuote } from "@/components/InstantQuote";
import { IPhonePrices, SellerFaq } from "@/components/IPhonePrices";
import Link from "next/link";
import { notFound } from "next/navigation";
const startWith = {
  "samsung-austin": "Samsung",
  "macbook-austin": "MacBook",
  "ps5-austin": "PS5",
  "gaming-laptop-austin": "Other",
} as const;
type Props = { params: Promise<{ market: string }> };
async function guide({ params }: Props) {
  const { market } = await params;
  return markets.find((m) => m.slug === market) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const { title, slug, first } = await guide(props);
  return {
    title,
    description: first,
    alternates: { canonical: "https://dgtechworld.com/sell/" + slug },
  };
}
export default async function Page(props: Props) {
  const m = await guide(props);
  if (m.slug === "iphone-austin")
    return (
      <StorefrontShell>
        <div className="container py-8 md:py-12">
          <IPhonePrices />
          <SellerFaq />
        </div>
      </StorefrontShell>
    );
  return (
    <StorefrontShell>
      <div className="container py-10">
        <div className="max-w-6xl mx-auto">
          <Link href="/sell" className="eyebrow inline-flex min-h-11 items-center">
            ← Sell your tech
          </Link>
          <h1 className="text-4xl font-bold tracking-tight mt-4">{m.title}</h1>
          <p className="my-4 leading-7">{m.first}</p>
          <p className="muted leading-7">{m.second}</p>
          <InstantQuote initial={startWith[m.slug as keyof typeof startWith]} />
          <nav
            aria-label="More seller guides"
            className="mt-8 grid text-sm underline [&>a]:py-3"
          >
            {markets
              .filter((x) => x !== m)
              .map((x) => (
                <Link key={x.slug} href={"/sell/" + x.slug}>
                  {x.title}
                </Link>
              ))}
          </nav>
        </div>
      </div>
    </StorefrontShell>
  );
}
