import type { NextConfig } from "next";

// Fail the build before any hosted preview can read or write a live catalog.
const preview = process.env.VERCEL_ENV === "preview" ||
  ["deploy-preview", "branch-deploy"].includes(process.env.CONTEXT ?? "");
if (preview && (process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") !==
    "https://bxjrsaeklxcxgetyyfdc.supabase.co" ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
  throw new Error("Preview requires the DigitalDen development database and a publishable key only.");
}

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }]
  }
};

export default nextConfig;
