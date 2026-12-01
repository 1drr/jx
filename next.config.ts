import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // OpenNext for Cloudflare requires the default Node.js runtime for routes
  // (no `export const runtime = "edge"` anywhere) — see opennext.js.org docs.
  images: {
    // R2-backed media will be served from the same domain; sizes for
    // responsive <Image> are configured per-usage with explicit dimensions.
    formats: ["image/avif", "image/webp"],
  },
};

// Exposes Cloudflare bindings in `next dev` (local D1/R2/KV via miniflare)
initOpenNextCloudflareForDev();

export default withNextIntl(nextConfig);
