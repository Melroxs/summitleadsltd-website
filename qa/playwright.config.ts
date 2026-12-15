import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";

/**
 * Event Book end-to-end suite.
 *
 * Required environment:
 *   E2E_SLUG          slug of an isolated QA event in the live backend
 *   E2E_ALBUM         title of an album that already exists on that event
 *   E2E_AUTH_STATE    optional path to a storageState file for the organiser
 *                     (create it once by signing in through the dashboard and
 *                     saving context.storageState(); moderation specs skip
 *                     when it is missing)
 *
 * The suite talks to the real Supabase backend. It never writes to the
 * original demo event and it never deletes the QA event.
 */
export default defineConfig({
  testDir: ".",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { outputFolder: "html-report", open: "never" }]],
  use: {
    baseURL,
    trace: "on",
    video: { mode: "on", size: { width: 1280, height: 800 } },
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    { name: "guest", testMatch: /guest\.spec\.ts/ },
    { name: "heic", testMatch: /heic\.spec\.ts/ },
    { name: "moderation", testMatch: /moderation\.spec\.ts/ },
    { name: "public", testMatch: /public\.spec\.ts/ },
    { name: "mobile", testMatch: /mobile\.spec\.ts/, use: { ...devices["iPhone 13"] } },
    { name: "preview", testMatch: /concept-preview\.spec\.ts/ },
  ],
});
