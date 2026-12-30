import type { Metadata } from "next";
import { ContactPage } from "@/components/ContactPage";
import { StorefrontShell } from "@/components/StorefrontShell";
export const metadata: Metadata = {
  title: "Contact",
  description: "Text or call DigitalDen at (512) 593-7387. Used electronics bought and sold in Austin and communities within 60 miles, by appointment.",
  alternates: { canonical: "/contact" },
};
export default function Page() {
  return (<StorefrontShell><ContactPage /></StorefrontShell>);
}
