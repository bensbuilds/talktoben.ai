import { expect, test } from "@playwright/test";

test("Technology Overview pills explain TalkToBen usage on hover", async ({ page }) => {
  await page.goto("/#under-the-hood");
  await expect(page.getByRole("heading", { name: "Technology Overview" })).toBeVisible();

  const typescript = page.getByRole("button", { name: /^TypeScript\./ });
  await typescript.scrollIntoViewIfNeeded();
  await typescript.hover();

  await expect(
    page.getByRole("tooltip").filter({
      hasText: "Shared language across both frontends and the generated OpenAPI client types.",
    }),
  ).toBeVisible();
});

test("keeps a right-edge tech label popup inside Technology Overview", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#under-the-hood");

  const section = page.locator("[data-region='hood-tech']");
  await expect(section).toBeVisible();
  const pills = section.getByRole("button");
  const count = await pills.count();
  let target = pills.first();
  let rightEdge = -1;
  for (let index = 0; index < count; index += 1) {
    const box = await pills.nth(index).boundingBox();
    if (box && box.x + box.width > rightEdge) {
      rightEdge = box.x + box.width;
      target = pills.nth(index);
    }
  }

  await target.scrollIntoViewIfNeeded();
  await target.hover();
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeVisible();

  const tipBox = await tip.boundingBox();
  const sectionBox = await section.boundingBox();
  expect(tipBox).not.toBeNull();
  expect(sectionBox).not.toBeNull();
  expect(tipBox!.x).toBeGreaterThanOrEqual(sectionBox!.x - 1);
  expect(tipBox!.x + tipBox!.width).toBeLessThanOrEqual(sectionBox!.x + sectionBox!.width + 1);
});
