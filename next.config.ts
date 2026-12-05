import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: { unoptimized: true },
};

export default nextConfig;

// Opt-in: `CF_DEV=1 npm run dev` gives `next dev` the local D1 binding from wrangler.jsonc.
// Without it, dev uses the in-memory store.
if (process.env.NODE_ENV === "development" && process.env.CF_DEV === "1") {
  initOpenNextCloudflareForDev();
}
