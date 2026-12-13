import { test, expect, type Page, type APIRequestContext } from "@playwright/test";

const MOCK_API = "http://127.0.0.1:4321";
const EVENT_PATH = "/e/mock-wedding";
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const ACCESS_TOKEN = "local-e2e-moderator-access-token";

async function resetMock(request: APIRequestContext) {
  const response = await request.post(`${MOCK_API}/__reset`);
  expect(response.ok()).toBeTruthy();
}

async function seedModeratorSession(page: Page, accessToken = ACCESS_TOKEN, email = "moderator@example.test") {
  const session = {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "local-e2e-refresh-token",
    user: {
      id: "local-e2e-owner-1",
      aud: "authenticated",
      role: "authenticated",
      email,
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
    },
  };
  // createBrowserClient from @supabase/ssr persists sessions in a base64url
  // cookie named from the Supabase project's first hostname segment.
  await page.context().addCookies([{
    name: "sb-127-auth-token",
    value: `base64-${Buffer.from(JSON.stringify(session), "utf8").toString("base64url")}`,
    url: "http://127.0.0.1:3011",
  }]);
}

async function mockCalls(request: APIRequestContext) {
  const response = await request.get(`${MOCK_API}/__calls`);
  expect(response.ok()).toBeTruthy();
  return (await response.json()).calls as Array<{ method: string; path: string; query: Record<string, string>; authorization: string; body: unknown }>;
}

test.describe("Event Book workflows against local Supabase mocks only", () => {
  test.beforeEach(async ({ page, request }) => {
    page.on("requestfailed", (request) => console.log(`[browser request failed] ${request.method()} ${request.url()} — ${request.failure()?.errorText || "unknown"}`));
    page.on("console", (message) => { if (message.type() === "error") console.log(`[browser console] ${message.text()}`); });
    await resetMock(request);
  });

  test("live public event reads approved memories and keeps pending guest submissions private", async ({ page }) => {
    await page.goto(EVENT_PATH);
    await expect(page.locator("main.live-event")).toHaveAttribute("data-event-concept", "editorial-estate");
    await expect(page.getByRole("heading", { name: "Amelia & James — Mock Event" })).toBeVisible();
    await expect(page.getByText("An approved message visible to guests.")).toBeVisible();
    await expect(page.getByText("The best dance floor and the kindest hosts.")).toHaveCount(0);
    await expect(page.locator("form.guest-form")).toBeVisible();
    await expect(page.getByRole("link", { name: /OPEN VENUE SLIDESHOW/ })).toHaveAttribute("href", EVENT_PATH + "/slideshow");
    await expect(page.getByRole("link", { name: /VIEW \/ PRINT DIGITAL BOOK/ })).toHaveAttribute("href", EVENT_PATH + "/book");

    for (const concept of ["modern-atelier", "grand-celebration"]) {
      const themeResponse = await page.request.post(`${MOCK_API}/__set-theme`, { data: { id: concept } });
      expect(themeResponse.ok()).toBeTruthy();
      await page.goto(EVENT_PATH);
      await expect(page.locator("main.live-event")).toHaveAttribute("data-event-concept", concept);
      await expect(page.getByRole("heading", { name: "Amelia & James — Mock Event" })).toBeVisible();
      await expect(page.locator("form.guest-form")).toBeVisible();
      await expect(page.getByRole("link", { name: /OPEN VENUE SLIDESHOW/ })).toHaveAttribute("href", EVENT_PATH + "/slideshow");
      await expect(page.getByRole("link", { name: /VIEW \/ PRINT DIGITAL BOOK/ })).toHaveAttribute("href", EVENT_PATH + "/book");
    }
  });

  test("guest creates a shared album and submits a consented photo and message", async ({ page, request }) => {
    await page.goto(EVENT_PATH);
    const form = page.locator("form.guest-form");
    await form.getByRole("button", { name: /CREATE NEW ALBUM/ }).click();
    await form.getByPlaceholder("e.g. The October Family").fill("The October Family — E2E");
    await form.getByPlaceholder("Your first name").fill("Casey");
    await form.getByPlaceholder("Your surname").fill("Guest");
    await form.getByRole("button", { name: "CREATE ALBUM" }).click();
    await expect(form.getByRole("status")).toContainText("Your shared album has been created");
    await expect(form.locator("select")).toHaveValue("66666666-6666-4666-8666-000000000001");

    await form.getByPlaceholder("Share a wish, a favourite moment or a few words for the hosts…").fill("A beautiful day, from the guest book test.");
    await form.locator('input[type="file"]').setInputFiles({
      name: "guest-memory.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("mock-jpeg-image-bytes"),
    });
    await form.locator('input[name="consent_to_display"]').check();
    await form.getByRole("button", { name: /ADD TO SELECTED ALBUM/ }).click();
    await expect(form.getByRole("status")).toContainText("sent to the event organiser for review");

    const calls = await mockCalls(request);
    const guestPosts = calls.filter((call) => call.path.endsWith("/event-guest") && call.method === "POST");
    expect(guestPosts.map((call) => (call.body as { action: string }).action)).toEqual(["create_album", "contribute"]);
    const createdAlbum = guestPosts[0].body as Record<string, unknown>;
    expect(createdAlbum.album_title).toBe("The October Family — E2E");
    expect(createdAlbum.first_name).toBe("Casey");
    expect(createdAlbum.last_name).toBe("Guest");
    const contribution = guestPosts[1].body as Record<string, unknown>;
    expect(contribution.album_id).toBe("66666666-6666-4666-8666-000000000001");
    expect(contribution.first_name).toBe("Casey");
    expect(contribution.last_name).toBe("Guest");
    expect(contribution.message).toBe("A beautiful day, from the guest book test.");
    expect(contribution.consent_to_display).toBe("true");
    expect(contribution.containsFile).toBe(true);

    await page.reload();
    await expect(page.getByText("A beautiful day, from the guest book test.")).toHaveCount(0);
  });

  test("organiser can request the existing email-link sign-in without account creation", async ({ page, request }) => {
    await page.goto("/event-book/dashboard");
    await expect(page.getByRole("heading", { name: /Sign in with your email/ })).toBeVisible();
    await page.getByLabel("Email address").fill("moderator@example.test");
    await page.getByRole("button", { name: /EMAIL ME A SIGN-IN LINK/ }).click();
    await expect(page.getByRole("heading", { name: "Check your inbox." })).toBeVisible();

    const calls = await mockCalls(request);
    const otp = calls.find((call) => call.path === "/auth/v1/otp");
    expect(otp).toBeTruthy();
    expect((otp?.body as { email?: string }).email).toBe("moderator@example.test");
    expect((otp?.body as { create_user?: boolean }).create_user).toBe(false);
  });

  test("authenticated moderator pauses uploads, reviews, approves, files, moves and restores memories", async ({ page, request }) => {
    await resetMock(request);
    const paginationResponse = await request.post(`${MOCK_API}/__enable-pagination`);
    expect(paginationResponse.ok()).toBeTruthy();
    await seedModeratorSession(page);
    await page.goto("/event-book/dashboard");

    await expect(page.getByText("Signed in as")).toContainText("moderator@example.test");
    const eventCard = page.locator(".event-dashboard-card").filter({ hasText: "Amelia & James — Mock Event" });
    await expect(eventCard).toBeVisible();
    await eventCard.getByRole("button", { name: "PAUSE UPLOADS" }).click();
    await expect(eventCard.getByRole("button", { name: "OPEN UPLOADS" })).toBeVisible();

    await eventCard.getByRole("button", { name: /REVIEW/ }).click();
    const pendingCard = page.locator(".event-review-card").filter({ hasText: "Maya Guest" });
    await expect(pendingCard).toBeVisible();
    await pendingCard.getByRole("button", { name: "APPROVE & FILE" }).click();
    await expect(pendingCard).toContainText("STATUS · APPROVED");

    await pendingCard.getByRole("button", { name: /CREATE NEW ALBUM/ }).click();
    await page.getByPlaceholder("New album title").fill("Afterparty memories");
    await pendingCard.getByRole("button", { name: "CREATE" }).click();
    await expect(page.getByRole("status")).toContainText('Created "Afterparty memories"');
    await pendingCard.getByRole("button", { name: "MOVE TO SELECTED ALBUM" }).click();
    await expect(page.getByRole("status")).toContainText("Contribution moved to the selected album");

    const rejectedCard = page.locator(".event-review-card").filter({ hasText: "Oliver Guest" });
    await rejectedCard.getByRole("button", { name: "RESTORE FOR REVIEW" }).click();
    await expect(rejectedCard).toContainText("STATUS · PENDING");

    await page.getByRole("button", { name: "LOAD MORE · 2 SHOWN" }).click();
    const mediaCard = page.locator(".event-review-card").filter({ hasText: "Approved Guest" });
    await expect(mediaCard).toBeVisible();
    const downloadLink = mediaCard.getByRole("link", { name: /DOWNLOAD MEDIA/ });
    await expect(downloadLink).toHaveAttribute("href", /token=local-e2e-signed-token/);
    await expect(downloadLink).toHaveAttribute("download", "");

    const calls = await mockCalls(request);
    const adminCalls = calls.filter((call) => call.path.endsWith("/event-admin"));
    expect(adminCalls.length).toBeGreaterThan(3);
    expect(adminCalls.every((call) => call.authorization === `Bearer ${ACCESS_TOKEN}`)).toBe(true);
    const actions = adminCalls
      .filter((call) => call.method === "POST")
      .map((call) => (call.body as { action: string }).action);
    expect(actions).toEqual(expect.arrayContaining(["update", "moderate", "create_album", "move_memory", "restore"]));
    const actionWithEventId = adminCalls.find((call) => call.method === "POST" && (call.body as { action?: string } | null)?.action === "moderate");
    expect((actionWithEventId?.body as { event_id?: string } | undefined)?.event_id).toBeUndefined();
    const memoryPages = adminCalls.filter((call) => call.method === "GET" && call.query.action === "memories" && call.query.event_id === EVENT_ID);
    expect(memoryPages.some((call) => call.query.offset === "0")).toBe(true);
    expect(memoryPages.some((call) => call.query.offset === "2")).toBe(true);
  });

  test("dashboard hides event controls when the admin endpoint rejects the bearer token", async ({ page, request }) => {
    const rejectedToken = "local-e2e-unrecognized-access-token";
    await seedModeratorSession(page, rejectedToken, "guest@example.test");
    await page.goto("/event-book/dashboard");

    await expect(page.locator(".event-dashboard-error")).toContainText("Please sign in to manage your events.");
    await expect(page.locator(".event-dashboard-card")).toHaveCount(0);
    const adminCalls = (await mockCalls(request)).filter((call) => call.path.endsWith("/event-admin"));
    expect(adminCalls.length).toBeGreaterThan(0);
    expect(adminCalls.every((call) => call.authorization === `Bearer ${rejectedToken}` && call.method === "GET")).toBe(true);
  });
});
