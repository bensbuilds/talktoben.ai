import { expect, test } from "./browser";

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
