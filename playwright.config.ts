import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  fullyParallel: true,
  // The preview server streams every section per-request against a local
  // D1; heavy parallelism starves the first renders (workers race the
  // stream). Two workers keep the suite fast without the contention, and
  // one retry absorbs cold-start flake in CI.
  workers: process.env.CI ? 2 : 2,
  retries: process.env.CI ? 1 : 0,
  reporter: "line",
  use: {
    // `npm run preview` serves the Workers-runtime build on 8787;
    // `npm run dev` (next dev) serves on 3000.
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // Pin locale negotiation: Bangla is the default storefront locale, so
    // "/" must not redirect to /en based on browser Accept-Language.
    locale: "bn-BD",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // Mobile-first: verify the 360px experience explicitly
    {
      name: "mobile",
      use: { ...devices["Pixel 5"] },
    },
  ],
});
