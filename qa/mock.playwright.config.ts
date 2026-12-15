import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3011";

export default defineConfig({
  testDir: ".",
  testMatch: /(?:concept-preview|mock-workflows)\.spec\.ts/,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 800 },
  },
  webServer: [
    {
      command: "node qa/mock-supabase.mjs",
      cwd: "..",
      url: "http://127.0.0.1:4321/__health",
      reuseExistingServer: false,
      timeout: 15_000,
    },
    {
      command: "pnpm exec next dev --hostname 127.0.0.1 --port 3011",
      cwd: "..",
      url: `${baseURL}/services/event-experiences`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        EVENTBOOK_NEXT_DIST_DIR: ".next-dev-e2e",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:4321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-e2e-public-key-only",
      },
    },
  ],
});
