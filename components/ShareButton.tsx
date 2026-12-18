"use client";
import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { useLang } from "@/components/Language";
/** Shareable product link: native share sheet, else copy to clipboard. */
export function ShareButton({ path, title, compact }:
  {path:string; title:string; compact?:boolean}) {
  const { t } = useLang();
  const [copied,setCopied] = useState(false);
  async function share(e:React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    const url = `${location.origin}${path}`;
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      throw new Error("no-share");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      try { await navigator.clipboard.writeText(url);
        setCopied(true); setTimeout(()=>setCopied(false),2000); } catch {}
    }
  }
  if (compact) return (
    <button type="button" onClick={share} aria-label={`${t("share")}: ${title}`}
      className="icon-btn !h-10 !w-10 shrink-0" style={{background:"var(--surface-2)"}}>
      {copied ? <Check size={17} className="text-[var(--success)]"/> : <Share2 size={17}/>}</button>);
  return (
    <button type="button" onClick={share} className="btn-ghost w-full">
      {copied ? <Check size={17} className="text-[var(--success)]"/> : <Share2 size={17}/>}
      {copied ? t("linkCopied") : t("share")}</button>);
}
