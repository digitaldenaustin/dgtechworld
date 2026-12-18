import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LanguageProvider } from "@/components/Language";
/* Public storefront chrome, applied per storefront page (no route group,
   so file moves stay pushable). Admin/auth pages never render this, so the
   customer header/footer cannot appear in the admin. Storefront is
   light-only by design: token overrides pin it even when the admin dark
   theme is saved. */
export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (<LanguageProvider><div className="storefront-light" style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
    <Header /><main style={{ flex: 1 }}>{children}</main><Footer /></div></LanguageProvider>);
}
