"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

/**
 * Password creation after accepting an invite (or a recovery link).
 * Requires the session established by /auth/callback. The password is sent
 * only to Supabase Auth via updateUser; it is never logged or stored here.
 */
export default function SetPasswordPage() {
  const [state, setState] = useState<"checking" | "ready" | "no-session">(
    "checking",
  );
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = createClient();
    if (!sb) {
      setState("no-session");
      return;
    }
    (async () => {
      // Fallback: if an invite link ever lands here directly with implicit
      // hash tokens, establish the session from them first.
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      if (accessToken && refreshToken) {
        await sb.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        window.history.replaceState(null, "", window.location.pathname);
      }
      const { data } = await sb.auth.getSession();
      if (data.session?.user) {
        setEmail(data.session.user.email ?? "");
        setState("ready");
      } else {
        setState("no-session");
      }
    })();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    const confirm = String(f.get("confirm") ?? "");
    if (password.length < 8) {
      setMsg("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setMsg("Passwords do not match.");
      return;
    }
    const sb = createClient();
    if (!sb) {
      setMsg("Supabase is not configured on this deployment.");
      return;
    }
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password });
    if (error) {
      setMsg(error.message);
      setBusy(false);
      return;
    }
    window.location.replace("/admin");
  }

  return (
    <div className="container py-16">
      <div className="card mx-auto max-w-md p-8">
        <h1 className="text-[26px] font-bold tracking-tight">Set your password</h1>
        {state === "checking" && (
          <p className="mt-3 text-[var(--text-2)]">Checking your session…</p>
        )}
        {state === "no-session" && (
          <>
            <p className="mt-4 rounded-xl bg-amber-50 p-3 font-bold text-amber-800">
              No active session. Open the invitation or password-reset link
              from your email first — it signs you in and brings you here.
            </p>
            <Link href="/admin/login" className="btn mt-5 justify-center py-3">
              Go to admin login
            </Link>
          </>
        )}
        {state === "ready" && (
          <>
            <p className="mt-3 text-[var(--text-2)]">
              {email ? (
                <>
                  Creating a password for <strong>{email}</strong>. You will
                  use it with this email to sign in to the admin dashboard.
                </>
              ) : (
                "Create a password for your admin account."
              )}
            </p>
            <form onSubmit={submit} className="mt-5 grid gap-3">
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input"
                placeholder="New password (8+ characters)"
              />
              <input
                name="confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input"
                placeholder="Confirm new password"
              />
              {msg && (
                <p className="rounded-xl bg-red-50 p-3 font-bold text-red-700">
                  {msg}
                </p>
              )}
              <button
                disabled={busy}
                className="btn justify-center py-3 disabled:opacity-60"
              >
                {busy ? "Saving…" : "Save password and open admin"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
