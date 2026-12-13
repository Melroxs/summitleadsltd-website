import { expect, test } from "@playwright/test";

const concepts = [
  { slug: "editorial-estate", cardTitle: "Editorial Estate", previewTitle: "The Editorial Estate" },
  { slug: "modern-atelier", cardTitle: "Modern Atelier", previewTitle: "The Modern Atelier" },
  { slug: "grand-celebration", cardTitle: "Grand Celebration", previewTitle: "Grand Celebration" },
];

test("commercial Event Book page retains packages, partner route and organiser portal", async ({ page }) => {
  await page.goto("/services/event-experiences");
  await expect(page.getByRole("heading", { name: /THE EVENT/i })).toBeVisible();
  await expect(page.getByText("Essential Memories")).toBeVisible();
  await expect(page.getByText("Celebration Experience")).toBeVisible();
  await expect(page.getByText("Premium Event Experience")).toBeVisible();
  await expect(page.getByText("Schools & Corporate")).toBeVisible();
  await expect(page.getByRole("link", { name: /ORGANISER LOGIN/i })).toHaveAttribute("href", "/event-book/dashboard");
  for (const concept of concepts) {
    await expect(page.getByRole("link", { name: new RegExp(concept.cardTitle, "i") })).toHaveAttribute("href", `/services/event-experiences/concepts/${concept.slug}`);
  }
});

test("concept previews are fictional, read-only and contain no contribution controls", async ({ page }) => {
  for (const concept of concepts) {
    await page.goto(`/services/event-experiences/concepts/${concept.slug}`);
    await expect(page.getByRole("heading", { name: concept.previewTitle })).toBeVisible();
    await expect(page.getByText(/FICTIONAL DESIGN DEMONSTRATION/i)).toBeVisible();
    await expect(page.getByText(/read-only/i)).toBeVisible();
    await expect(page.locator("input[type=file]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /approve|reject|upload|submit/i })).toHaveCount(0);
  }
});

test("each commissioned design keeps the real guest workflow and shared album links", async ({ page }) => {
  const cases = [
    { slug: "mock-estate", design: "editorial-estate" },
    { slug: "mock-atelier", design: "modern-atelier" },
    { slug: "mock-grand", design: "grand-celebration" },
  ];
  for (const item of cases) {
    await page.goto(`/e/${item.slug}`);
    await expect(page.locator(`main[data-event-design="${item.design}"]`)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Amelia & James" })).toBeVisible();
    await expect(page.locator('input[name="file"]')).toBeAttached();
    await expect(page.locator('input[name="consent_to_display"]')).toBeAttached();
    await expect(page.getByRole("link", { name: /OPEN ALBUM/i })).toHaveAttribute("href", `/e/${item.slug}/album/album-shared`);
    await expect(page.getByRole("link", { name: /OPEN VENUE SLIDESHOW/i })).toHaveAttribute("href", `/e/${item.slug}/slideshow`);
    await expect(page.getByRole("link", { name: /VIEW \/ PRINT DIGITAL BOOK/i })).toHaveAttribute("href", `/e/${item.slug}/book`);
    await page.goto(`/e/${item.slug}/album/album-shared`);
    await expect(page.locator(`main[data-event-design="${item.design}"]`)).toBeVisible();
    await expect(page.getByText("A beautiful day shared with everyone.")).toBeVisible();
    await page.goto(`/e/${item.slug}/slideshow`);
    await expect(page.locator(`main[data-event-design="${item.design}"]`)).toBeVisible();
    await page.goto(`/e/${item.slug}/book`);
    await expect(page.locator(`main[data-event-design="${item.design}"]`)).toBeVisible();
  }
});

test("unknown and legacy theme IDs continue to use the existing public event page", async ({ page }) => {
  await page.goto("/e/mock-legacy");
  await expect(page.locator("main.event-public-page[data-event-theme]")).toBeVisible();
  await expect(page.locator("main[data-event-design]")).toHaveCount(0);
});


test("commissioned designs and concept previews fit a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of ["mock-estate", "mock-atelier", "mock-grand"]) {
    await page.goto(`/e/${slug}`);
    await expect(page.locator("main[data-event-design]")).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(hasHorizontalOverflow).toBe(false);
  }
  await page.goto("/services/event-experiences/concepts/editorial-estate");
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(hasHorizontalOverflow).toBe(false);
});
