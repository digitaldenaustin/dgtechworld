import { StorefrontShell } from "@/components/StorefrontShell";
import { PhoneRanges } from "@/components/PhoneRanges";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Range } from "@/lib/selling";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "iPhone price guide in Austin",
  description:
    "Explore estimated local iPhone selling prices and check available inventory at DigitalDen.",
  alternates: { canonical: "/pricing/iphones" },
};
export default async function Page() {
  const db = (await createClient()) as unknown as SupabaseClient | null;
  const result = await db?.rpc("iphone_price_ranges");
  return (
    <StorefrontShell>
      <div className="container py-10">
        <div className="mx-auto max-w-4xl">
          {(!result || result.error) && (
            <p role="alert">
              Prices are temporarily unavailable. Please enquire for current
              pricing.
            </p>
          )}
          <PhoneRanges ranges={(result?.data ?? []) as Range[]} />
        </div>
      </div>
    </StorefrontShell>
  );
}
