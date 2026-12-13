import { test, expect } from "@playwright/test";

const concepts = [
  ["editorial-estate", "The Editorial Estate"],
  ["modern-atelier", "The Modern Atelier"],
  ["grand-celebration", "The Grand Celebration"],
] as const;

test.describe("Event Book product and illustrative concepts (local-only)", () => {
  test("preserves all four package prices and existing enquiry routes", async ({ page }) => {
    await page.goto("/services/event-experiences");
    for (const price of ["R1,250", "R2,500", "R4,500", "From R5,500"]) {
      await expect(page.getByText(price, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: /ORGANISER LOGIN/ })).toHaveAttribute("href", "/event-book/dashboard");
    for (const [id] of concepts) {
      await expect(page.locator(`a[href="/services/event-experiences/concepts/${id}"]`)).toBeVisible();
    }
    await expect(page.getByRole("link", { name: /VIEW WEDDING DEMO/ })).toHaveAttribute("href", "https://event-book-wedding-demo.vercel.app/");
  });

  for (const [id, title] of concepts) {
    test(`${title} renders its distinct sample and enquiry path`, async ({ page }) => {
      await page.goto(`/services/event-experiences/concepts/${id}`);
      await expect(page.locator("main")).toHaveAttribute("data-event-concept", id);
      await expect(page.getByRole("heading", { name: "Amelia & James" })).toBeVisible();
      await expect(page.getByText("CONCEPT PREVIEW", { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: /ENQUIRE/ }).first()).toHaveAttribute("href", /\/contact\?service=Event%20Memory%20Experience/);
      await expect(page.locator("form.guest-form")).toHaveCount(0);
    });
  }

  test("gallery supports keyboard navigation and focus restoration", async ({ page }) => {
    await page.goto("/services/event-experiences/concepts/editorial-estate");
    const first = page.getByRole("button", { name: /Open Official Wedding Photography image preview/ });
    await first.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog).toContainText("October Family");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(first).toBeFocused();
  });

  test("mobile previews avoid horizontal overflow and honor reduced motion", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [id] of concepts) {
      await page.goto(`/services/event-experiences/concepts/${id}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `${id} should fit a 390px viewport`).toBe(false);
      const motion = await page.locator(".concept-button").first().evaluate((element) => getComputedStyle(element).transitionDuration);
      const milliseconds = motion.split(",").map((duration) => duration.trim().endsWith("ms") ? parseFloat(duration) : parseFloat(duration) * 1000);
      expect(milliseconds.every((duration) => duration <= 0.1)).toBe(true);
    }
  });
});
