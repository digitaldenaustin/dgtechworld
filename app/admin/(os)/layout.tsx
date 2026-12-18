import { redirect } from "next/navigation";
import { getAuthState } from "@/lib/auth";
import { AdminShell } from "@/components/AdminShell";
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAuthState();
  if (auth.mode === "setup") return (
    <div className="container" style={{ paddingTop: 72, paddingBottom: 72 }}>
      <div className="card mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-[13px] text-lg font-bold text-white"
          style={{ background: "linear-gradient(145deg,#2563eb,#1e40af)" }}>D</span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">Digital Den OS isn&apos;t set up yet</h1>
        <p className="muted mt-3 leading-7">
          The dashboard is locked until the owner account is connected.
          {process.env.NODE_ENV === "development" && (
            <> For local development, set <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-sm">ADMIN_DEV_PASSCODE</code> in
            <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-sm">.env.local</code>,
            or connect the database per <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-sm">supabase/README.md</code>.</>)}
        </p>
      </div></div>);
  if (auth.mode === "login") redirect("/admin/login");
  return <AdminShell email={auth.email} mode={auth.mode}>{children}</AdminShell>;
}
