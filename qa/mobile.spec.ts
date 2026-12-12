import { test, expect } from "@playwright/test";
import { installCorsShim, eventPath } from "./support";

test.describe("Mobile layout", () => {
  test("event page fits the viewport without horizontal scrolling", async ({ page }) => {
    await installCorsShim(page);
    await page.goto(eventPath);
    await expect(page.locator("h1")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
    await expect(page.locator("form.guest-form")).toBeVisible();
  });
});
