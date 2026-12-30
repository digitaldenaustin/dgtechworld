import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LanguageProvider } from "@/components/Language";
import { ActivityTracker } from "@/components/ActivityTracker";
import type { Lang } from "@/lib/i18n";
/* Public storefront chrome, applied per storefront page (no route group,
   so file moves stay pushable). Admin/auth pages never render this, so the
   customer header/footer cannot appear in the admin. Storefront is
   light-only by design: token overrides pin it even when the admin dark
   theme is saved. Pages written in one language pass `lang`, so they open in
   it whatever the visitor chose before. */
export function StorefrontShell({ children, lang }: { children: React.ReactNode; lang?: Lang }) {
  return (<LanguageProvider initial={lang}><ActivityTracker /><div className="storefront-light" style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
    <Header /><main style={{ flex: 1 }}>{children}</main><Footer /></div></LanguageProvider>);
}
