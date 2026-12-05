import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page is rendered per request (CSP nonces), so no incremental cache is needed.
export default defineCloudflareConfig({});
