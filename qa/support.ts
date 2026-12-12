import type { Page } from "@playwright/test";

export const SLUG = process.env.E2E_SLUG || "event-book-qa-test-december-2026-aa694d";
export const ALBUM = process.env.E2E_ALBUM || "October Family QA Album";
export const AUTH_STATE = process.env.E2E_AUTH_STATE || "";

export const eventPath = `/e/${SLUG}`;

/**
 * Some local test hosts (for example a Cloud VM preview hostname) are not in
 * the Edge Function CORS allow-list, which only permits summitleadsltd.com and
 * *-melroxs-projects.vercel.app. When that happens the browser blocks the
 * response even though the backend answered correctly. This shim re-issues the
 * request through Playwright and adds the header for this origin only. It does
 * not change the application or the backend.
 */
export async function installCorsShim(page: Page) {
  await page.route("https://uokatifyufwmltdqmyvs.supabase.co/functions/v1/**", async (route) => {
    const request = route.request();
    const pageOrigin = new URL(page.url() || "https://summitleadsltd.com").origin;
    const headers = { ...request.headers() };
    delete headers["origin"];
    delete headers["referer"];
    if (request.method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": pageOrigin,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
          "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
        },
      });
      return;
    }
    try {
      const response = await route.fetch({ headers });
      await route.fulfill({
        response,
        headers: { ...response.headers(), "access-control-allow-origin": pageOrigin, "access-control-allow-credentials": "true" },
      });
    } catch {
      // The page or context can close while this request is still in flight.
      await route.abort().catch(() => {});
    }
  });
}
