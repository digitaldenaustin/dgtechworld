"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/**
 * Landing page for Supabase auth email links (invite, recovery, magic link).
 *
 * Flows handled:
 *  - token_hash: /auth/callback?token_hash=...&type=recovery
 *      -> verifyOtp({ token_hash, type }), but ONLY after the user clicks
 *         Continue. Email security scanners prefetch links with a GET; if
 *         verification ran on page load, the scanner would consume the
 *         single-use token and the real click would fail as
 *         "invalid or has expired". Requiring an explicit click (a POST
 *         from this page) makes prefetching harmless.
 *  - PKCE:     /auth/callback?code=...            -> exchangeCodeForSession
 *  - Implicit: /auth/callback#access_token=...&refresh_token=...&type=invite
 *              -> setSession
 * Invite/recovery landings continue to /auth/set-password so the admin can
 * create a password; anything else goes to /admin. An explicit internal
 * ?next=/path wins over the type default. Tokens are never logged and are
 * scrubbed from the URL/history as soon as they are captured.
 */

const TOKEN_HASH_TYPES: EmailOtpType[] = [
  "recovery",
  "invite",
  "signup",
  "magiclink",
  "email_change",
  "email",
];

type PendingTokenHash = {
  tokenHash: string;
  type: EmailOtpType;
  next: string | null;
};

function destinationFor(type: string | null, next: string | null) {
  return (
    next ??
    (type === "invite" || type === "recovery" ? "/auth/set-password" : "/admin")
  );
}

export default function AuthCallbackPage() {
  const [status, setStatus] = useState<"processing" | "confirm" | "error">(
    "processing",
  );
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const ran = useRef(false);
  const verifyingRef = useRef(false);
  const pendingRef = useRef<PendingTokenHash | null>(null);
  const [pendingType, setPendingType] = useState<EmailOtpType | null>(null);

  useEffect(() => {
    if (ran.current) return; // tokens/codes are single-use; never process twice
    ran.current = true;

    // Parse the URL BEFORE creating the Supabase client: its
    // detectSessionInUrl may consume and clear the hash tokens first.
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = query.get("code");
    const tokenHash = query.get("token_hash");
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
      setStatus("error");
      return;
    }

    // token_hash flow: capture in memory, scrub the URL immediately, and
    // wait for an explicit click before consuming the single-use token.
    if (tokenHash) {
      if (!type || !TOKEN_HASH_TYPES.includes(type as EmailOtpType)) {
        setError(
          "This sign-in link is missing a valid link type. " +
            "Request a fresh invitation or password reset email.",
        );
        setStatus("error");
        return;
      }
      pendingRef.current = {
        tokenHash,
        type: type as EmailOtpType,
        next,
      };
      setPendingType(type as EmailOtpType);
      window.history.replaceState(null, "", window.location.pathname);
      setStatus("confirm");
      return;
    }

    const sb = createClient();
    if (!sb) {
      setError("Supabase is not configured on this deployment.");
      setStatus("error");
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
        setStatus("error");
        return;
      }
      // Scrub tokens/code from the address bar and history before moving on.
      window.history.replaceState(null, "", window.location.pathname);
      window.location.replace(destinationFor(type, next));
    })();
  }, []);

  async function confirmTokenHash() {
    const pending = pendingRef.current;
    if (!pending || verifyingRef.current) return; // consume exactly once
    verifyingRef.current = true;
    setVerifying(true);

    const sb = createClient();
    if (!sb) {
      setError("Supabase is not configured on this deployment.");
      setStatus("error");
      return;
    }

    const { error: err } = await sb.auth.verifyOtp({
      token_hash: pending.tokenHash,
      type: pending.type,
    });
    // The token is spent either way; never allow a second attempt with it.
    pendingRef.current = null;
    if (err) {
      setError(err.message);
      setStatus("error");
      return;
    }
    window.history.replaceState(null, "", window.location.pathname);
    window.location.replace(destinationFor(pending.type, pending.next));
  }

  const setsPassword = pendingType === "recovery" || pendingType === "invite";

  return (
    <div className="container py-16">
      <div className="card mx-auto max-w-md p-8">
        {status === "confirm" ? (
          <>
            <h1 className="text-[26px] font-bold tracking-tight">Confirm it&rsquo;s you</h1>
            <p className="mt-3 text-[var(--text-2)]">
              {setsPassword
                ? "Click Continue to verify this secure link and set your password."
                : "Click Continue to verify this secure link and sign in."}{" "}
              This extra step stops email security scanners from using up
              your one-time link before you do.
            </p>
            <button
              type="button"
              onClick={confirmTokenHash}
              disabled={verifying}
              className="btn mt-5 w-full justify-center py-3 disabled:opacity-60"
            >
              {verifying
                ? "Verifying…"
                : setsPassword
                  ? "Continue to set password"
                  : "Continue"}
            </button>
          </>
        ) : status === "error" ? (
          <>
            <h1 className="text-[26px] font-bold tracking-tight">Link problem</h1>
            <p className="mt-4 rounded-xl bg-red-50 p-3 font-bold text-red-700">
              {error}
            </p>
            <p className="mt-4 text-[var(--text-2)]">
              This link may have expired or already been used — each link
              works only once. Go to the login page and use “Forgot
              password” to get a fresh link, or ask for a new invitation.
              Don&rsquo;t reuse an old email link.
            </p>
            <Link href="/admin/login" className="btn mt-5 justify-center py-3">
              Go to admin login
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-[26px] font-bold tracking-tight">Signing you in…</h1>
            <p className="mt-3 text-[var(--text-2)]">
              Verifying your secure link and setting up your session…
            </p>
          </>
        )}
      </div>
    </div>
  );
}
