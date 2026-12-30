"use client";
import { useEffect } from "react";
import { logActivity } from "@/lib/activity";
/** Records contact taps anywhere on the storefront. Add data-activity to a
 *  link to describe it; otherwise the page path is used. */
export function ActivityTracker() {
  useEffect(() => {
    logActivity("visit", location.pathname);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const kind = href.startsWith("sms:")
        ? "text"
        : href.startsWith("tel:")
          ? "call"
          : href.startsWith("mailto:")
            ? "email"
            : /^https:\/\/(www\.)?(instagram|facebook)\.com\//.test(href)
              ? "social"
              : null;
      if (!kind) return;
      const what = a.getAttribute("data-activity");
      logActivity(
        kind,
        [
          kind === "social" ? (href.includes("instagram") ? "Instagram" : "Facebook") : "",
          what || "From page " + location.pathname,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
