// Package the OpenNext build for Cloudflare Pages (advanced mode, _worker.js).
// Run after `npx opennextjs-cloudflare build`. Output: .pages/dist
//   1. wrangler bundles .open-next/worker.js into one file (dry run, nothing uploaded)
//   2. static assets are copied next to it
//   3. _routes.json sends static files straight to the CDN, everything else to the worker
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const assets = join(root, ".open-next", "assets");
const out = join(root, ".pages", "dist");
const bundle = join(root, ".pages", "bundle");

if (!existsSync(join(root, ".open-next", "worker.js"))) {
  console.error("No .open-next/worker.js. Run `npx opennextjs-cloudflare build` first.");
  process.exit(1);
}

rmSync(join(root, ".pages", "dist"), { recursive: true, force: true });
rmSync(bundle, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const r = spawnSync(npx, ["wrangler", "deploy", "--dry-run", "--outdir", JSON.stringify(bundle)], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  // Stops wrangler handing the command to `opennextjs-cloudflare deploy` (same flag OpenNext sets itself).
  env: { ...process.env, OPEN_NEXT_DEPLOY: "true" },
});
if (r.status !== 0) process.exit(r.status ?? 1);

cpSync(assets, out, { recursive: true });
renameSync(join(bundle, "worker.js"), join(out, "_worker.js"));
rmSync(bundle, { recursive: true, force: true });
rmSync(join(out, "BUILD_ID"), { force: true });

const exclude = ["/_next/static/*"];
for (const name of readdirSync(out)) {
  if (name === "_next" || name.startsWith("_worker") || name === "_routes.json") continue;
  exclude.push(`/${name}`);
}
writeFileSync(join(out, "_routes.json"), JSON.stringify({ version: 1, include: ["/*"], exclude }, null, 2));
console.log(`Pages output ready in .pages/dist (${exclude.length} static routes skip the worker).`);
