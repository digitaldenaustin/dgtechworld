import type { NextConfig } from "next";

// Fail the build before any hosted preview can read or write a live catalog.
const preview = process.env.VERCEL_ENV === "preview" ||
  ["deploy-preview", "branch-deploy"].includes(process.env.CONTEXT ?? "");

// Netlify preview contexts set server-only vars to the exact placeholder
// "zz-preview-off-2026" so production values cannot be inherited. Allow only that
// placeholder (or empty); any real-looking value still blocks the preview.
const placeholder = (value: string | undefined) =>
  value === undefined || value === "" || value === "zz-preview-off-2026";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const realServiceRoleKey = !placeholder(serviceRoleKey) &&
  ((serviceRoleKey?.length ?? 0) > 20 || /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(serviceRoleKey ?? ""));
const serverSupabaseUrl = process.env.SUPABASE_URL;
const prodServerUrl = !placeholder(serverSupabaseUrl) &&
  (serverSupabaseUrl?.includes("nwkxemdesqrdpresknqe") ?? false);
if (preview && (process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") !==
    "https://bxjrsaeklxcxgetyyfdc.supabase.co" ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || realServiceRoleKey || prodServerUrl)) {
  throw new Error("Preview requires the DigitalDen development database and a publishable key only.");
}

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }]
  }
};

export default nextConfig;
