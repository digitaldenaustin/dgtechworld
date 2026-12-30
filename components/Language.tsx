"use client";
import {currentChannel} from "@/lib/acquisition";
import { createContext, useContext, useEffect, useState } from "react";
import { STRINGS, type Lang, type StringKey } from "@/lib/i18n";
const Ctx = createContext<{lang:Lang; setLang:(l:Lang)=>void; t:(k:StringKey)=>string; cat:(c:string)=>string}>(
  { lang:"en", setLang:()=>{}, t:k=>STRINGS.en[k], cat:c=>c });
export const useLang = () => useContext(Ctx);
/** Storefront-only EN/ES. Persists in localStorage; admin stays English. */
export function LanguageProvider({ children, initial }:{children:React.ReactNode; initial?:Lang}) {
  useEffect(()=>{ currentChannel(); },[]);
  const [lang,setLangState] = useState<Lang>(initial ?? "en");
  useEffect(()=>{ if(initial) return; try { const saved = localStorage.getItem("dda-lang");
    if (saved==="es"||saved==="en") setLangState(saved); } catch {} },[initial]);
  useEffect(()=>{ document.documentElement.lang = lang; },[lang]);
  const setLang = (l:Lang) => { setLangState(l);
    try { localStorage.setItem("dda-lang",l); } catch {} };
  const t = (k:StringKey) => STRINGS[lang][k];
  const cat = (c:string) => STRINGS[lang].categories[c] ?? c;
  return <Ctx.Provider value={{lang,setLang,t,cat}}>{children}</Ctx.Provider>;
}
/** Translated string usable from server components. */
export function T({ k }:{k:StringKey}) { const {t}=useLang(); return <>{t(k)}</>; }
export function LangToggle({ dark=false }:{dark?:boolean}) {
  const {lang,setLang} = useLang();
  return (<div className={`flex shrink-0 overflow-hidden rounded-[10px] border ${dark?"border-white/25 bg-white/5":"border-[var(--line-strong)]"}`}
      role="group" aria-label="Language / Idioma">
    {(["en","es"] as Lang[]).map(l=>(
      <button key={l} type="button" onClick={()=>setLang(l)} aria-pressed={lang===l}
        className="min-h-[38px] px-2.5 text-[13px] font-bold uppercase"
        style={dark?(lang===l?{background:"#fff",color:"#0b0f16"}:{color:"#cbd5e1"}):(lang===l?{background:"var(--text)",color:"var(--surface)"}:{color:"var(--text-2)"})}>
        {l}</button>))}
  </div>);
}
