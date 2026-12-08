import { expectAccessible } from "./accessibility";
import { test } from "./browser";

/**
 * Axe WCAG scans. CI runs these as report-only (`continue-on-error`) so color
 * and contrast flakes do not block merges; fix real violations when they appear.
 */
test("has no WCAG A or AA violations on the full page", async ({ page }) => {
  await page.goto("/");
  await expectAccessible(page);
});

test("has no WCAG A or AA violations on the embed", async ({ page }) => {
  await page.goto("/embed");
  await expectAccessible(page);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("has no WCAG A or AA violations on the compact page", async ({ page }) => {
    await page.goto("/");
    await expectAccessible(page);
  });
});
