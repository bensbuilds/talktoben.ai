import { expect, test } from "@playwright/test";

test("Technology Overview pills explain TalkToBen usage on hover", async ({ page }) => {
  await page.goto("/#under-the-hood");
  const hood = page.locator("[data-region='hood-tech']");
  await expect(hood.getByRole("heading", { name: "Technology Overview" })).toBeVisible();

  const typescript = hood.getByRole("button", { name: /^TypeScript\./ });
  await typescript.scrollIntoViewIfNeeded();
  await typescript.hover();

  await expect(
    page.getByRole("tooltip").filter({
      hasText: "Shared language across both frontends and the generated OpenAPI client types.",
    }),
  ).toBeVisible();
});
