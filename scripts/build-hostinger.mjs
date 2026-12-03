// Builds the static site for Hostinger shared hosting into ./out
//   node scripts/build-hostinger.mjs
// (middleware.ts only exists for `next dev`; a static export cannot use it, so it is moved aside during the build)
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const mw = "middleware.ts", off = "middleware.ts.off";
if (fs.existsSync(mw)) fs.renameSync(mw, off);
let code = 1;
try {
  fs.rmSync("out", { recursive: true, force: true });
  const r = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env: { ...process.env, EXPORT: "1" } });
  code = r.status ?? 1;
} finally {
  if (fs.existsSync(off)) fs.renameSync(off, mw);
}
if (code === 0) {
  // never ship local test uploads or secrets
  fs.rmSync("out/api/config.local.php", { force: true });
  console.log("\nStatic site ready in ./out  (upload its contents to public_html)");
}
process.exit(code);
