import type { Metadata } from "next";
import { DeviceRequestForm } from "@/components/DeviceRequestForm";
import { StorefrontShell } from "@/components/StorefrontShell";

export const metadata: Metadata = {
  title: "Request a Device - DigitalDen Austin",
  description: "Tell DigitalDen Austin which used device you are looking for and we will notify you when a matching device is available.",
  alternates: { canonical: "/request-device" },
};

export default async function RequestDevicePage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}) { const q=await searchParams;
  return (
    <StorefrontShell>
      <div className="container py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">Request a device</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">Looking for something specific?</h1>
          <p className="muted mt-4 text-lg leading-8">Tell us what you want and your budget. We will contact you when a matching tested device becomes available.</p>
          <DeviceRequestForm defaultOpen search={q.search||q.device||""} category={q.category||""} maxPrice={q.maxPrice||q.budget||""} />
        </div>
      </div>
    </StorefrontShell>
  );
}
