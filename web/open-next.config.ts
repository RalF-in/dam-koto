import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page reads live prices from Neon, so no incremental cache (and no R2) is needed.
export default defineCloudflareConfig({});
