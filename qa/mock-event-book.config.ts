import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: /event-book-mock\.spec\.ts/,
  timeout: 60_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on",
    screenshot: "only-on-failure",
    viewport: { width: 1365, height: 900 },
  },
  webServer: [
    {
      command: "node qa/mock-event-guest-server.mjs",
      cwd: "..",
      url: "http://127.0.0.1:54321/health",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: "corepack pnpm@11.25.0 dev",
      cwd: "..",
      url: "http://127.0.0.1:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "mock-publishable-key",
      },
    },
  ],
});
