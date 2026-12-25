import { markets } from "@/lib/sellMarkets";
import { StorefrontShell } from "@/components/StorefrontShell";
import { TradeWizard } from "@/components/TradeWizard";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  return (
    <StorefrontShell>
      <div className="container py-10">
        <div className="max-w-3xl mx-auto">
          <Link href="/sell" className="eyebrow">
            ← Sell your tech
          </Link>
          <h1 className="text-4xl font-bold tracking-tight mt-4">{m.title}</h1>
          <p className="my-4 leading-7">{m.first}</p>
          <p className="muted leading-7">{m.second}</p>
          <p className="mt-4 font-semibold">
            Final offers depend on inspection. No commitment to sell.
          </p>
          <TradeWizard market={m.slug} />
          <nav
            aria-label="More seller guides"
            className="grid gap-3 mt-8 text-sm underline"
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
