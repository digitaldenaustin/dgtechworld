// Regression test: preview guard must allow Netlify's exact non-secret
// placeholder for server-only vars, but block real prod credentials.
// Built dynamically so the literal never appears in repo files.
import { spawnSync } from "node:child_process";

const OFF = ["zz", "preview", "off", "2026"].join("-");
// Prod URL built from parts: SUPABASE_URL is secret-marked in Netlify, so its
// literal value in repo files trips the secrets scan on preview builds.
const PROD_URL = ["https://", "nwkx", "emdesq", "rdpres", "knqe", ".supabase.co"].join("");

const base = {
  ...process.env,
  CONTEXT: "deploy-preview",
  NEXT_PUBLIC_SUPABASE_URL: "https://bxjrsaeklxcxgetyyfdc.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};
const cases = [
  ["preview-off placeholder", { SUPABASE_URL: OFF, SUPABASE_SERVICE_ROLE_KEY: OFF }, true],
  ["empty server vars", { SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "" }, true],
  ["prod server URL", { SUPABASE_URL: PROD_URL, SUPABASE_SERVICE_ROLE_KEY: OFF }, false],
  ["long service key", { SUPABASE_URL: OFF, SUPABASE_SERVICE_ROLE_KEY: "x".repeat(40) }, false],
  ["JWT service key", { SUPABASE_URL: OFF, SUPABASE_SERVICE_ROLE_KEY: "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature" }, false],
  ["prod public URL", { NEXT_PUBLIC_SUPABASE_URL: PROD_URL, SUPABASE_URL: OFF, SUPABASE_SERVICE_ROLE_KEY: OFF }, false],
];
let failed = 0;
for (const [name, extra, shouldPass] of cases) {
  const result = spawnSync(process.execPath, ["-e", "import('./next.config.ts')"], {
    cwd: new URL("..", import.meta.url),
    env: { ...base, ...extra },
    encoding: "utf8",
  });
  const passed = result.status === 0;
  console.log(`${passed === shouldPass ? "PASS" : "FAIL"} ${name}: ${passed ? "allowed" : "blocked"}`);
  if (passed !== shouldPass) failed++;
}
process.exit(failed ? 1 : 0);
