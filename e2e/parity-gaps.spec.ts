import type { Page } from "@playwright/test";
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
  // Offline fallback still fills the rail with the public name.
  await expect(page.locator("[data-region='profile-name']")).toHaveText("Benjamin Gregg");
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

/** Record document scroll while a header link runs, then require in-between positions. */
async function easedScrollSamples(page: Page, click: () => Promise<void>) {
  const samplesPromise = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const values: number[] = [];
        const started = performance.now();
        const tick = () => {
          values.push(Math.round(window.scrollY));
          if (performance.now() - started < 1000) {
            requestAnimationFrame(tick);
            return;
          }
          resolve(values);
        };
        requestAnimationFrame(tick);
      }),
  );
  await click();
  return samplesPromise;
}

function expectEasedScroll(samples: number[]) {
  const unique = [...new Set(samples)];
  expect(unique.length).toBeGreaterThan(3);
  expect(unique.at(-1) ?? 0).toBeGreaterThan(unique[0] ?? 0);
}

test("eases header links to page sections the way whoisben.dev does", async ({ page }) => {
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior))
    .toBe("smooth");

  const hoodLink = page
    .getByRole("navigation", { name: "Page sections" })
    .getByRole("link", { name: "Under the Hood" });
  await expect(hoodLink).toBeVisible();
  const samples = await easedScrollSamples(page, () => hoodLink.click());
  expectEasedScroll(samples);
  await expect(page).toHaveURL(/#under-the-hood$/);
  await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();
});

test.describe("phone header", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("eases the compact menu link to Under the Hood", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const hoodLink = page
      .getByRole("navigation", { name: "Page sections" })
      .getByRole("link", { name: "Under the Hood" });
    await expect(hoodLink).toBeVisible();
    const samples = await easedScrollSamples(page, () => hoodLink.click());
    expectEasedScroll(samples);
    await expect(page).toHaveURL(/#under-the-hood$/);
    await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();
  });
});

test("eases the brand link back to the top of the page", async ({ page }) => {
  await page.goto("/");
  const hoodLink = page
    .getByRole("navigation", { name: "Page sections" })
    .getByRole("link", { name: "Under the Hood" });
  await hoodLink.click();
  await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();

  const brand = page.getByRole("link", { name: "TalkToBen AI" });
  await expect(brand).toHaveAttribute("href", "#top");
  const samples = await easedScrollSamples(page, () => brand.click());
  const unique = [...new Set(samples)];
  expect(unique.length).toBeGreaterThan(3);
  expect(unique.at(-1) ?? 0).toBeLessThan(unique[0] ?? 0);
  await expect(page).toHaveURL(/#top$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(8);
  await expect(page.locator("[data-region='header']")).toBeInViewport();
});

test.describe("phone brand", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("returns to the top of the page from the header brand", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("navigation", { name: "Page sections" })
      .getByRole("link", { name: "Under the Hood" })
      .click();
    await expect(page.getByRole("heading", { name: "Under the Hood" })).toBeInViewport();

    await page.getByRole("link", { name: "TalkToBen AI" }).click();
    await expect(page).toHaveURL(/#top$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(8);
    await expect(page.locator("[data-region='header']")).toBeInViewport();
  });
});

test("jumps header links when the visitor prefers reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior))
    .toBe("auto");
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

test("keeps audience, backend, and theme on the embed link", async ({ page }) => {
  await page.goto("/?backend=python&for=Affirm-PBA-Growth&theme=light&devtools=1");
  const embed = page.locator("#under-the-hood").getByRole("link", { name: "/embed", exact: true });
  const origin = new URL(page.url()).origin;
  await expect(embed).toHaveAttribute(
    "href",
    `${origin}/embed?for=affirm-pba-growth&backend=python&theme=light`,
  );
});

test("leaves the embed link bare when no embed query applies", async ({ page }) => {
  await page.goto("/?devtools=1&frontend=angular");
  const embed = page.locator("#under-the-hood").getByRole("link", { name: "/embed", exact: true });
  const origin = new URL(page.url()).origin;
  await expect(embed).toHaveAttribute("href", `${origin}/embed`);
});

test("keeps Under the Hood section structure across frontends", async ({ page }) => {
  await page.goto("/#under-the-hood");
  const hood = page.locator("#under-the-hood");

  await expect(hood.getByRole("heading", { name: "Why I built TalkToBen" })).toBeVisible();
  await expect(hood.getByRole("heading", { name: "How TalkToBen works" })).toBeVisible();
  await expect(hood.locator("figcaption", { hasText: "Architecture" })).toBeVisible();
  await expect(hood.getByRole("heading", { name: "Technology Overview" })).toBeVisible();
  await expect(hood.getByRole("heading", { name: "How I Build" })).toBeVisible();
  await expect(hood.getByRole("heading", { name: "Explore the Source" })).toBeVisible();

  const whoisben = hood.getByRole("link", { name: "whoisben.dev" });
  await expect(whoisben).toHaveAttribute("href", /[?&]theme=/);
  await expect(whoisben).toHaveAttribute("href", /[?&]frontend=(next|angular)/);

  await expect(hood.locator('a[href*="github.com/bensbuilds/"]').first()).toBeVisible();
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
