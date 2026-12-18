# Phase 2.1 screenshots

Before/after screenshots could not be captured in the build environment:
no Chromium/Firefox/Playwright/wkhtmltoimage is installed, and installing a
browser was out of scope (no paid services; keep the repo dependency-free).

Capture after deployment to the preview branch, signed in as admin:
- Before: git worktree at commit d38e12e (pre-redesign), or the previous
  Vercel preview deployment.
- After: current preview alias.
- Pages: / (storefront), /inventory, /sell, /admin, /admin/inventory.
- Widths: 375, 390, 430, 768, 1440. Themes: light and dark (admin toggle).
- Save as before-<page>-<width>.png / after-<page>-<width>.png in this folder.
