"use client";
import { useEffect } from "react";
import MarketingPage from "../marketing/page";

export default function InboxPage() {
  useEffect(() => {
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const el = document.getElementById("inquiry-inbox");
      if (el) {
        el.scrollIntoView({ block: "start" });
        if (tries > 4) window.clearInterval(timer);
      } else if (tries > 40) {
        window.clearInterval(timer);
      }
    }, 300);
    return () => window.clearInterval(timer);
  }, []);
  return <MarketingPage />;
}
