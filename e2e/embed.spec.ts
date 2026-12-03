import contract from "./fixture-profile.json";
import { expect, test } from "./browser";

test("shows the composer and omits the full-page sections", async ({ page }) => {
  await page.goto("/embed");

  await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible();
  await expect(
    page.getByText("Ask me anything about experience, stack, projects, or what's next."),
  ).toBeVisible();
  await expect(page.getByText(contract.profile.openingMessage)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Under the Hood" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "About Me" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveCount(0);
});
