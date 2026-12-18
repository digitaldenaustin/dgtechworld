"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
const NAV = [["/admin","Dashboard"],["/admin/inventory","Inventory"],
  ["/admin/sales","Sales & Purchases"],["/admin/expenses","Expenses"],
  ["/admin/customers","Customers"],["/admin/ads","Advertising"],["/","View storefront"]];
export function AdminShell({ email, mode, children }:
  { email:string; mode:string; children:React.ReactNode }) {
  const path = usePathname();
  const [dark,setDark]=useState(false);
  useEffect(()=>{ const d=localStorage.getItem("dda-theme")==="dark";
    setDark(d); document.documentElement.classList.toggle("dark",d); },[]);
  const toggle=()=>{ const d=!dark; setDark(d);
    document.documentElement.classList.toggle("dark",d);
    localStorage.setItem("dda-theme",d?"dark":"light"); };
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex max-w-[1400px]">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 md:flex">
          <div className="text-xl font-black">Digital Den OS</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-widest text-blue-600">
            {mode==="dev"?"Local dev mode":"Supabase admin"}</div>
          <nav className="mt-8 grid gap-1">
            {NAV.map(([href,label])=>(
              <Link key={href} href={href}
                className={`rounded-xl px-3 py-2.5 font-bold ${path===href?"bg-blue-600 text-white":"hover:bg-slate-100 dark:hover:bg-slate-800"}`}>
                {label}</Link>))}
          </nav>
          <div className="mt-auto grid gap-3 text-sm">
            <div className="text-slate-500">{email}</div>
            <button onClick={toggle} className="btn-ghost justify-center">{dark?"Light mode":"Dark mode"}</button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
            <div className="flex items-center justify-between">
              <b>Digital Den OS</b>
              <button onClick={toggle} className="btn-ghost">{dark?"Light":"Dark"}</button>
            </div>
            <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {NAV.map(([href,label])=>(
                <Link key={href} href={href}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold ${path===href?"bg-blue-600 text-white":"bg-slate-100 dark:bg-slate-800"}`}>
                  {label}</Link>))}
            </nav>
          </header>
          <main className="p-4 md:p-8">{children}</main>
        </div>
      </div>
    </div>);
}
