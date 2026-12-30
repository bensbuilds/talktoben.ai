import { expect, test } from "./browser";

const title = "talktoben.ai - Chat with Ben’s AI";
const description =
  "Explore my engineering experience, projects, and technical background through an interactive AI-powered portfolio.";

test("exposes share tags and a canonical home URL", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical?.replace(/\/$/, "")).toBe("https://talktoben.ai");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    description,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://talktoben.ai/images/portraits/portrait.jpg",
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary");
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://talktoben.ai/images/portraits/portrait.jpg",
  );
});
