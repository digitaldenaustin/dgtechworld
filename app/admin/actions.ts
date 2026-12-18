"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
/** Local dev-mode login. Only works when ADMIN_DEV_PASSCODE is set in the
 *  environment (never hard-coded, never set in production). */
export async function devLogin(formData: FormData) {
  const pass = process.env.ADMIN_DEV_PASSCODE;
  const given = String(formData.get("passcode") ?? "");
  if (!pass) redirect("/admin/login?error=not-configured");
  if (!given || given !== pass) redirect("/admin/login?error=bad-passcode");
  const jar = await cookies();
  jar.set("dda-dev-admin", "1", { httpOnly: true, sameSite: "lax",
    path: "/admin", maxAge: 60*60*12 });
  redirect("/admin");
}
export async function devLogout() {
  const jar = await cookies();
  jar.delete("dda-dev-admin");
  redirect("/admin/login");
}
