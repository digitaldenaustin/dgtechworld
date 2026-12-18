// Broken-link / route check. Usage: node scripts/check-links.mjs [baseUrl]
// Default: development preview. Reports status per route; exits 1 on failure.
const base = (process.argv[2] ??
  "https://dgtechworld-git-development-digital-den-os-digitaldenaustin.vercel.app")
  .replace(/\/$/, "");
const routes = ["/", "/inventory", "/sell", "/robots.txt", "/sitemap.xml",
  "/used-electronics/used-iphones-austin", "/admin/login"];
let failed = 0;
for (const r of routes) {
  try {
    const res = await fetch(base + r, { redirect: "manual" });
    const ok = res.status < 400 || [301, 302, 307, 308].includes(res.status);
    console.log(`${ok ? "OK " : "FAIL"} ${res.status} ${r}`);
    if (!ok) failed++;
  } catch (e) { console.log(`FAIL ERR ${r} ${e.message}`); failed++; }
}
process.exit(failed ? 1 : 0);
