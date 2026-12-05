// Generates a random SESSION_SECRET and stores it as a secret without printing it.
//   Pages (yapped.pages.dev):  node scripts/set-session-secret.mjs --pages
//   Workers:                   node scripts/set-session-secret.mjs
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pages = process.argv.includes("--pages");
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const cmd = pages
  ? `${npx} wrangler pages secret put SESSION_SECRET --project-name yapped`
  : `${npx} wrangler secret put SESSION_SECRET`;
const child = spawn(cmd, { cwd: pages ? join(root, "cf-pages") : root, stdio: ["pipe", "inherit", "inherit"], shell: true });
child.stdin.end(randomBytes(48).toString("base64url"));
child.on("exit", (code) => process.exit(code ?? 1));
