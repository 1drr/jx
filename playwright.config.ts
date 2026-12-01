import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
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
