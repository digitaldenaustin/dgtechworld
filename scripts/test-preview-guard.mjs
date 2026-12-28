// Regression test: preview guard must allow Netlify's exact "zz-preview-off-2026"
// placeholder for server-only vars, but block real prod credentials.
import { spawnSync } from "node:child_process";

const base = {
  ...process.env,
  CONTEXT: "deploy-preview",
  NEXT_PUBLIC_SUPABASE_URL: "https://bxjrsaeklxcxgetyyfdc.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};
const cases = [
  ["zz-preview-off-2026 placeholder", { SUPABASE_URL: "zz-preview-off-2026", SUPABASE_SERVICE_ROLE_KEY: "zz-preview-off-2026" }, true],
  ["empty server vars", { SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "" }, true],
  ["prod server URL", { SUPABASE_URL: "https://nwkxemdesqrdpresknqe.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "zz-preview-off-2026" }, false],
  ["long service key", { SUPABASE_URL: "zz-preview-off-2026", SUPABASE_SERVICE_ROLE_KEY: "x".repeat(40) }, false],
  ["JWT service key", { SUPABASE_URL: "zz-preview-off-2026", SUPABASE_SERVICE_ROLE_KEY: "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature" }, false],
  ["prod public URL", { NEXT_PUBLIC_SUPABASE_URL: "https://nwkxemdesqrdpresknqe.supabase.co", SUPABASE_URL: "zz-preview-off-2026", SUPABASE_SERVICE_ROLE_KEY: "zz-preview-off-2026" }, false],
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
