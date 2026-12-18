# Google Search Console — preparation

Status: **prepared, not yet verified.** No account action taken.

## What's ready in code
- `app/layout.tsx` emits the Google verification meta tag when the env var
  `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` is set (Vercel → Project → Settings
  → Environment Variables). Unset = no tag, no placeholder value shipped.
- `robots.txt` allows `/`, disallows `/admin`, points to
  `https://www.dgtechworld.com/sitemap.xml`.
- `sitemap.xml` is dynamic: home, inventory, sell, and published product
  URLs only (unpublished/pending-verification inventory never appears).

## Owner steps to activate (after production deployment approval)
1. Go to search.google.com/search-console, sign in with the business Google
   account (owner enters credentials directly; never share passwords/2FA).
2. Add property: **Domain** `dgtechworld.com` (DNS TXT verification at the
   registrar) — preferred, covers www + apex. Or URL-prefix
   `https://www.dgtechworld.com` with the HTML-tag method below.
3. HTML-tag method: copy only the `content="..."` token, set it as
   `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Vercel (Production + Preview),
   redeploy, then click Verify.
4. Submit sitemap: `sitemap.xml`. Check Coverage/Pages for indexing errors.
5. Optional: Bing Webmaster Tools can import the verified GSC property.

## Guardrails
- Do not verify on the preview alias as if it were production.
- DNS changes need explicit owner approval (registrar still to confirm).
- Review queries monthly; fix real indexing issues, don't chase stuffing.
