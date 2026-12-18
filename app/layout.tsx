import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";
import { HERO_HEADLINE, HERO_TAGLINE, SERVICE_PHRASE_WITH_RADIUS } from "@/lib/brand";
const SITE = "https://www.dgtechworld.com";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `Digital Den Austin | ${HERO_HEADLINE}`,
           template: "%s | Digital Den Austin" },
  description: `${HERO_TAGLINE} Shop tested pre-owned iPhones, PS5 consoles, MacBooks, cameras and electronics. ${SERVICE_PHRASE_WITH_RADIUS} Inspect and test before paying.`,
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  applicationName: "Digital Den OS",
  appleWebApp: { capable: true, title: "Digital Den", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
           apple: [{ url: "/apple-icon", sizes: "180x180" }] },
  openGraph: { type: "website", siteName: "Digital Den Austin", url: SITE,
    title: `Digital Den Austin | ${HERO_HEADLINE}`,
    description: `${HERO_TAGLINE} Tested used electronics with honest condition notes. ${SERVICE_PHRASE_WITH_RADIUS}` },
  twitter: { card: "summary_large_image",
    title: "Digital Den Austin", description: `${HERO_HEADLINE} ${HERO_TAGLINE} ${SERVICE_PHRASE_WITH_RADIUS}` },
  robots: { index: true, follow: true },
  // Google Search Console: set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in
  // Vercel env (owner-provided token) — no code change needed to verify.
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" },
               { media: "(prefers-color-scheme: dark)", color: "#0a0c10" }],
};
/* Apply the saved theme before first paint (admin toggle wins, else system).
   Storefront pages force light via their layout wrapper class. */
const themeInit = `(function(){try{var t=localStorage.getItem("dda-theme");
if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))
document.documentElement.classList.add("dark")}catch(e){}})()`;
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="en" suppressHydrationWarning><body>
    <script dangerouslySetInnerHTML={{ __html: themeInit }} />
    {children}<ServiceWorker /></body></html>);
}
