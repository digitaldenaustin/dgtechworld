import type { Metadata } from "next";
import { DeviceRequestForm, RequestIntro } from "@/components/DeviceRequestForm";
import { StorefrontShell } from "@/components/StorefrontShell";

export const metadata: Metadata = {
  title: "Request a Device",
  description: "Tell DigitalDen which used device you are looking for and we will notify you when a matching device is available.",
  alternates: { canonical: "/request-device" },
};

export default async function RequestDevicePage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}) { const q=await searchParams;
  return (
    <StorefrontShell>
      <div className="container py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <RequestIntro />
          <DeviceRequestForm defaultOpen search={q.search||q.device||""} category={q.category||""} maxPrice={q.maxPrice||q.budget||""} />
        </div>
      </div>
    </StorefrontShell>
  );
}
