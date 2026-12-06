import type { Page } from "@playwright/test";
import { expect, test } from "./browser";

/** Next.js is the reference. PLAYWRIGHT_BASE_URL is the other frontend. */
const referenceOrigin = "http://127.0.0.1:3100";
const candidateOrigin = process.env.PLAYWRIGHT_BASE_URL ?? referenceOrigin;

type MenuAppearance = {
  fontSize: string;
  lineHeight: string;
  scrollbarWidth: string;
  scrolls: boolean;
  arrowButtonsSuppressed: boolean;
};

type FieldOutline = {
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
};

type CaretPlacement = {
  extraBelow: number;
  lineHeight: number;
};

function origins(): string[] {
  return [...new Set([referenceOrigin, candidateOrigin])];
}

/** Open More and read the menu item type plus the thin-scrollbar contract. */
async function readMenu(page: Page, origin: string): Promise<MenuAppearance> {
  await page.goto(`${origin}/`);
  await page.getByRole("button", { name: /More/ }).click();
  const menu = page.locator("[data-region='more-menu']");
  await expect(menu).toBeVisible();
  return menu.evaluate((element) => {
    const item = element.querySelector("button");
    const itemStyle = item ? getComputedStyle(item) : null;
    let arrowButtonsSuppressed = false;
    const visit = (rules: CSSRule[]) => {
      for (const rule of rules) {
        if ("cssRules" in rule) {
          const nested = (rule as CSSGroupingRule).cssRules;
          visit([...nested]);
        }
        const styleRule = rule as CSSStyleRule;
        if (
          styleRule.selectorText?.includes("::-webkit-scrollbar-button") &&
          styleRule.style.width === "0px"
        ) {
          arrowButtonsSuppressed = true;
        }
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        visit([...sheet.cssRules]);
      } catch {
        // A cross-origin sheet is not one of ours.
      }
    }
    const style = getComputedStyle(element);
    return {
      fontSize: itemStyle?.fontSize ?? "",
      lineHeight: itemStyle?.lineHeight ?? "",
      scrollbarWidth: style.scrollbarWidth,
      scrolls: element.scrollHeight > element.clientHeight,
      arrowButtonsSuppressed,
    };
  });
}

/**
 * Focused message field outline. Browsers still report a width and color when
 * outline-style is none, so the style is the visible contract.
 */
async function readOutline(page: Page, origin: string): Promise<FieldOutline> {
  await page.goto(`${origin}/`);
  const field = page.locator("[data-region='message']");
  await field.focus();
  return field.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
    };
  });
}

/** Tab icon SVG, ignoring whitespace and comments. */
async function readIcon(page: Page, origin: string): Promise<string> {
  await page.goto(`${origin}/`);
  const href = await page.evaluate(() => {
    const link =
      document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]') ??
      document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    return link?.href ?? "";
  });
  expect(href, `${origin} icon link`).not.toBe("");
  const response = await page.request.get(href);
  expect(response.ok(), href).toBe(true);
  const svg = await response.text();
  return svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Distance from the last text line to the bottom of the element that paints the caret.
 * A caret that wraps onto its own line is about one line taller.
 */
async function readCaret(page: Page, origin: string): Promise<CaretPlacement> {
  await page.goto(`${origin}/`);
  const message = page.getByRole("textbox", { name: "Message" });
  await expect(message).toBeEnabled();
  await message.fill("Hello");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".is-typing")].some((node) => {
        const opening = node.closest("[data-region='opening']");
        return opening == null && (node.textContent ?? "").includes("Fi");
      }),
    undefined,
    { timeout: 15_000 },
  );
  return page.evaluate(() => {
    const typing = [...document.querySelectorAll(".is-typing")]
      .filter((node) => node.closest("[data-region='opening']") == null)
      .at(-1);
    if (!typing) {
      throw new Error("The reply finished before the caret could be measured");
    }
    const hosts = [...typing.querySelectorAll("p, li")].filter((element) => {
      const content = getComputedStyle(element, "::after").content;
      return content !== "none" && content !== "normal";
    });
    const host = hosts.at(-1);
    if (!host) {
      throw new Error("The typing caret is missing");
    }
    const range = document.createRange();
    range.selectNodeContents(host);
    const line = [...range.getClientRects()].filter((rect) => rect.height > 0).at(-1);
    if (!line) {
      throw new Error("The typing caret has no text line");
    }
    return {
      extraBelow: host.getBoundingClientRect().bottom - line.bottom,
      lineHeight: line.height,
    };
  });
}

function caretOnLastLine(placement: CaretPlacement): boolean {
  return placement.extraBelow <= placement.lineHeight * 0.5;
}

test.describe("desktop appearance", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("uses the same More menu type and thin scrollbar", async ({ page }) => {
    const reference = await readMenu(page, referenceOrigin);
    const candidate = await readMenu(page, candidateOrigin);
    expect(candidate).toEqual(reference);
    expect(reference).toMatchObject({
      fontSize: "14px",
      lineHeight: "20px",
      scrollbarWidth: "thin",
      scrolls: true,
      arrowButtonsSuppressed: true,
    });
  });

  test("keeps a hidden outline on the focused message field", async ({ page }) => {
    const reference = await readOutline(page, referenceOrigin);
    const candidate = await readOutline(page, candidateOrigin);
    expect(reference.outlineStyle).toBe("none");
    expect(candidate.outlineStyle).toBe("none");
  });

  test("uses the same tab icon", async ({ page }) => {
    const reference = await readIcon(page, referenceOrigin);
    const candidate = await readIcon(page, candidateOrigin);
    expect(candidate).toBe(reference);
    expect(reference).toContain(">b<");
    expect(reference).toContain('fill="#8eb4cc"');
  });

  test("keeps the typing caret on the last line", async ({ page }) => {
    for (const origin of origins()) {
      const placement = await readCaret(page, origin);
      expect(
        caretOnLastLine(placement),
        `${origin} caret sits ${placement.extraBelow}px below a ${placement.lineHeight}px line`,
      ).toBe(true);
    }
  });
});
