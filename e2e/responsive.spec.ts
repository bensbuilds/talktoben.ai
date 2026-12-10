import contract from "./fixture-profile.json";
import { expect, test } from "./browser";

const featuredStarter = contract.profile.starters[0];

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens page sections from the compact header", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(contract.profile.openingMessage)).toBeVisible();

    await expect(page.getByRole("button", { name: "Suggested questions" })).toBeVisible();
    await expect(page.getByRole("button", { name: featuredStarter })).toBeHidden();

    await expect(page.getByRole("link", { name: "About Me" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Under the Hood" })).toBeHidden();

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "About Me" })).toBeVisible();
    const hoodLink = page.getByRole("link", { name: "Under the Hood" });
    await expect(hoodLink).toBeVisible();
    await hoodLink.click();
    await expect(page).toHaveURL(/#under-the-hood$/);
    await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();
  });
});

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("shows starter questions and the architecture section", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
    await expect(page.getByRole("link", { name: "About Me" })).toBeVisible();
    const hoodLink = page.getByRole("link", { name: "Under the Hood" });
    await expect(hoodLink).toBeVisible();
    await hoodLink.click();
    await expect(page).toHaveURL(/#under-the-hood$/);
    await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();
    await expect(page.getByRole("button", { name: "Suggested questions" })).toBeHidden();
    await expect(page.getByRole("button", { name: featuredStarter })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeVisible();
  });
});
