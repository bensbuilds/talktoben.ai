import contract from "./fixture-profile.json";
import { expect, test } from "./browser";

test("shows the fixture opening and a streamed reply", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText(contract.profile.openingMessage)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();

  await page.getByRole("textbox", { name: "Message" }).fill("Hello");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByText("Hello", { exact: true })).toBeVisible();
  await expect(page.getByText(contract.reply)).toBeVisible();
});

test("sends the message when Enter is pressed", async ({ page }) => {
  await page.goto("/");

  const message = page.getByRole("textbox", { name: "Message" });
  await message.fill("Hello from the keyboard");
  await message.press("Enter");

  await expect(page.getByText("Hello from the keyboard", { exact: true })).toBeVisible();
  await expect(page.getByText(contract.reply)).toBeVisible();
});

test("toggles the color theme from the header", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(contract.profile.openingMessage)).toBeVisible();

  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
});
