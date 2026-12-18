import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
const SITE = "https://www.dgtechworld.com";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Digital Den Austin | Premium Electronics. Better Prices. Local Pickup.",
           template: "%s | Digital Den Austin" },
  description: "Shop tested pre-owned iPhones, PS5 consoles, MacBooks, cameras and electronics for local pickup in North Austin, Pflugerville and Round Rock. Inspect and test before paying.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Digital Den Austin", url: SITE,
    title: "Digital Den Austin | Premium Electronics. Better Prices. Local Pickup.",
    description: "Tested used electronics with honest condition notes and local pickup in North Austin, Texas." },
  twitter: { card: "summary_large_image",
    title: "Digital Den Austin", description: "Premium electronics. Better prices. Local pickup in North Austin." },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="en"><body><Header /><main>{children}</main><Footer /></body></html>);
}
