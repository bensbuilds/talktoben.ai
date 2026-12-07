import { expect, test } from "./browser";

/**
 * Locks visitor UX paths the layout/chat suites do not assert.
 * Runs against Next by default and against Angular when PLAYWRIGHT_BASE_URL points there.
 */

test("honors ?theme=light before the toggle is used", async ({ page }) => {
  await page.goto("/?theme=light");
  await expect(page.locator("html")).toHaveClass(/light/);
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
});

test("applies embed host theme messages without a reload", async ({ page }) => {
  await page.goto("/embed");
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.evaluate(() => {
    window.postMessage({ type: "talktoben:set-theme", theme: "light" }, "*");
  });

  await expect(page.locator("html")).toHaveClass(/light/);
});

test("keeps chat usable when the profile API fails", async ({ page }) => {
  await page.goto("/?for=fixture-fail");

  await expect(
    page.getByText("You've reached Ben's digital counterpart.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
  // Offline fallback still fills the rail with Ben's public name.
  await expect(page.locator("[data-region='profile-name']")).toHaveText("Ben");
});

test("renders assistant inline and fenced code", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Message" }).fill("__CODE__");
  await page.getByRole("button", { name: "Send message" }).click();

  const reply = page.getByRole("listitem").filter({ hasText: "npm test" });
  await expect(reply.locator("code").filter({ hasText: "npm test" })).toBeVisible();
  await expect(reply.locator("pre code")).toHaveText("const n = 1;");
});

test("shows Ask Ben for a gap-style reply", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Message" }).fill("__ASK_BEN__");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(
    page.getByRole("button", { name: "Send this question to the real Ben" }),
  ).toBeVisible();
});

test("smooth-scrolls Under the Hood from an in-reply link", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Message" }).fill("__HOOD__");
  await page.getByRole("button", { name: "Send message" }).click();

  const hoodLink = page.getByRole("link", { name: "Under the Hood" }).first();
  await expect(hoodLink).toBeVisible();
  await hoodLink.click();
  await expect(page).toHaveURL(/#under-the-hood$/);
  await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();
});

test("linkifies a URL in a user message", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Message" }).fill("See https://whoisben.dev please");
  await page.getByRole("button", { name: "Send message" }).click();

  const userBubble = page.getByRole("listitem").filter({ hasText: "See whoisben.dev please" });
  await expect(userBubble.getByRole("link", { name: "whoisben.dev" })).toHaveAttribute(
    "href",
    "https://whoisben.dev",
  );
});

test("exposes a skip link to the message composer", async ({ page }) => {
  await page.goto("/");
  const skip = page.getByRole("link", { name: "Skip to message" });
  await skip.focus();
  await expect(skip).toBeVisible();
  await skip.press("Enter");
  await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused();
});
