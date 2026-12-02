import { expectAccessible } from "./accessibility";
import { expect, test } from "./browser";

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

test("reaches the message field from the keyboard", async ({ page }) => {
  await page.goto("/");
  const message = page.getByRole("textbox", { name: "Message" });
  for (let stop = 0; stop < 30; stop += 1) {
    if (await message.evaluate((element) => element === document.activeElement)) {
      break;
    }
    await page.keyboard.press("Tab");
  }
  await expect(message).toBeFocused();
});
