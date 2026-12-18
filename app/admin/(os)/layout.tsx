import { redirect } from "next/navigation";
import { getAuthState } from "@/lib/auth";
import { AdminShell } from "@/components/AdminShell";
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index:false, follow:false } };
export default async function AdminLayout({ children }:{children:React.ReactNode}) {
  const auth = await getAuthState();
  if (auth.mode==="setup") return (
    <div className="container py-16"><div className="card mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-black">Admin setup required</h1>
      <p className="mt-4 leading-7 text-slate-600">No Supabase project is connected and no
      local dev passcode is set, so the admin dashboard is locked. To use it locally, set
      <code className="mx-1 rounded bg-slate-100 px-1">ADMIN_DEV_PASSCODE</code> in
      <code className="mx-1 rounded bg-slate-100 px-1">.env.local</code> (never in production),
      or connect Supabase per <code className="rounded bg-slate-100 px-1">supabase/README.md</code>
      and add your email to the admin allowlist.</p>
    </div></div>);
  if (auth.mode==="login") redirect("/admin/login");
  return <AdminShell email={auth.email} mode={auth.mode}>{children}</AdminShell>;
}
