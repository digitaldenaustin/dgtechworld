"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

/**
 * Landing page for Supabase auth email links (invite, recovery, magic link).
 *
 * Handles both flows Supabase can redirect with:
 *  - PKCE:     /auth/callback?code=...            -> exchangeCodeForSession
 *  - Implicit: /auth/callback#access_token=...&refresh_token=...&type=invite
 *              -> setSession
 * Invite/recovery landings continue to /auth/set-password so the admin can
 * create a password; anything else goes to /admin. An explicit internal
 * ?next=/path (set by the forgot-password flow) wins over the type default.
 */
export default function AuthCallbackPage() {
  const [error, setError] = useState("");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // tokens/codes are single-use; never process twice
    ran.current = true;

    // Parse the URL BEFORE creating the Supabase client: its
    // detectSessionInUrl may consume and clear the hash tokens first.
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = query.get("code");
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const type = hash.get("type") ?? query.get("type");
    const nextParam = query.get("next");
    const next =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : null;

    const urlError =
      query.get("error_description") ??
      hash.get("error_description") ??
      query.get("error") ??
      hash.get("error");
    if (urlError) {
      setError(decodeURIComponent(urlError.replace(/\+/g, " ")));
      return;
    }

    const sb = createClient();
    if (!sb) {
      setError("Supabase is not configured on this deployment.");
      return;
    }

    (async () => {
      let failure: string | null = null;
      if (code) {
        const { error: err } = await sb.auth.exchangeCodeForSession(code);
        failure = err?.message ?? null;
      } else if (accessToken && refreshToken) {
        const { error: err } = await sb.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        failure = err?.message ?? null;
      } else {
        // No tokens in the URL: detectSessionInUrl may already have
        // established the session, or the link was already used.
        const { data } = await sb.auth.getSession();
        if (!data.session) {
          failure =
            "This sign-in link is invalid or has already been used. " +
            "Request a fresh invitation or password reset email.";
        }
      }
      if (failure) {
        setError(failure);
        return;
      }
      // Scrub tokens/code from the address bar and history before moving on.
      window.history.replaceState(null, "", window.location.pathname);
      const destination =
        next ??
        (type === "invite" || type === "recovery"
          ? "/auth/set-password"
          : "/admin");
      window.location.replace(destination);
    })();
  }, []);

  return (
    <div className="container py-16">
      <div className="card mx-auto max-w-md p-8">
        <h1 className="text-3xl font-black">Signing you in…</h1>
        {error ? (
          <>
            <p className="mt-4 rounded-xl bg-red-50 p-3 font-bold text-red-700">
              {error}
            </p>
            <p className="mt-4 text-slate-600">
              The link may have expired. Go to the login page and use
              “Forgot password” to get a fresh link, or ask for a new
              invitation.
            </p>
            <Link href="/admin/login" className="btn mt-5 justify-center py-3">
              Go to admin login
            </Link>
          </>
        ) : (
          <p className="mt-3 text-slate-600">
            Verifying your secure link and setting up your session…
          </p>
        )}
      </div>
    </div>
  );
}
