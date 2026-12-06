import type { Page } from "@playwright/test";
import { expect, test } from "./browser";
import contract from "./fixture-profile.json";

/** Next.js is the reference. PLAYWRIGHT_BASE_URL is the other frontend. */
const referenceOrigin = "http://127.0.0.1:3100";
const candidateOrigin = process.env.PLAYWRIGHT_BASE_URL ?? referenceOrigin;

type Box = { x: number; y: number; width: number; height: number };

/**
 * Geist rounds the short résumé labels differently in the two frontends.
 * A layout shift is larger than this.
 */
const PIXEL_TOLERANCE = 2;
type Region = { name: string; hidden: boolean; box: Box | null };

/**
 * Box of every `data-region` on the page. Coordinates are rounded to the
 * nearest pixel. A difference larger than `PIXEL_TOLERANCE` is a mismatch.
 */
async function measure(page: Page, origin: string): Promise<Region[]> {
  await page.goto(`${origin}/`);
  const opening = page.locator("[data-region='opening']");
  await expect(opening).toBeVisible();
  await page.waitForFunction(
    (expected) => {
      const element = document.querySelector("[data-region='opening']");
      if (!element) {
        return false;
      }
      return (
        element.querySelector(".is-typing") == null &&
        (element.textContent ?? "").includes(expected)
      );
    },
    contract.profile.openingMessage,
    { timeout: 15_000 },
  );
  await opening.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        const started = performance.now();
        function settled() {
          const style = getComputedStyle(element);
          const transform = style.transform;
          const atRest =
            style.opacity === "1" &&
            (transform === "none" || transform === "matrix(1, 0, 0, 1, 0, 0)");
          if (atRest || performance.now() - started > 1000) {
            resolve();
            return;
          }
          requestAnimationFrame(settled);
        }
        settled();
      }),
  );

  return page.locator("[data-region]").evaluateAll((elements) =>
    elements.map((element) => {
      const name = element.getAttribute("data-region") ?? "";
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const hidden =
        style.display === "none" ||
        style.visibility === "hidden" ||
        (typeof element.checkVisibility === "function" &&
          !element.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }));
      const box = hidden
        ? null
        : {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          };
      return { name, hidden, box };
    }),
  );
}

/** Every region that is missing, extra, shown on only one page, or a different size. */
function mismatches(reference: Region[], candidate: Region[]): string[] {
  const problems: string[] = [];
  const count = (regions: Region[], name: string) =>
    regions.filter((region) => region.name === name).length;
  const names = [...new Set([...reference, ...candidate].map((region) => region.name))].sort();

  for (const name of names) {
    const referenceCount = count(reference, name);
    const candidateCount = count(candidate, name);
    if (referenceCount !== 1 || candidateCount !== 1) {
      problems.push(`${name}: Next.js has ${referenceCount}, this page has ${candidateCount}`);
      continue;
    }
    const ref = reference.find((region) => region.name === name);
    const cand = candidate.find((region) => region.name === name);
    if (!ref || !cand) {
      continue;
    }
    if (ref.hidden !== cand.hidden) {
      problems.push(
        `${name}: ${ref.hidden ? "hidden" : "visible"} on Next.js, ${cand.hidden ? "hidden" : "visible"} on this page`,
      );
      continue;
    }
    if (ref.hidden || !ref.box || !cand.box) {
      continue;
    }
    // The architecture section's height follows its copy. Position and width still have to match.
    const fields =
      name === "under-the-hood"
        ? (["x", "y", "width"] as const)
        : (["x", "y", "width", "height"] as const);
    const parts = fields.flatMap((field) => {
      const delta = cand.box![field] - ref.box![field];
      if (Math.abs(delta) <= PIXEL_TOLERANCE) {
        return [];
      }
      const sign = delta > 0 ? "+" : "";
      return [`${field} ${ref.box![field]}→${cand.box![field]} (${sign}${delta})`];
    });
    if (parts.length > 0) {
      problems.push(`${name}: ${parts.join(", ")}`);
    }
  }
  return problems;
}

/** Portrait top against the starter row. Hidden starters, such as on a phone, are skipped. */
function alignmentProblems(regions: Region[], label: string): string[] {
  const portrait = regions.find((region) => region.name === "portrait");
  const starters = regions.find((region) => region.name === "starters");
  if (!portrait?.box || !starters?.box || portrait.hidden || starters.hidden) {
    return [];
  }
  const delta = portrait.box.y - starters.box.y;
  if (delta === 0) {
    return [];
  }
  const sign = delta > 0 ? "+" : "";
  return [
    `${label} portrait top ${portrait.box.y} vs starters top ${starters.box.y} (${sign}${delta})`,
  ];
}

for (const [name, viewport] of [
  ["desktop", { width: 1280, height: 800 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test("matches every Next.js region", async ({ page }) => {
      const reference = await measure(page, referenceOrigin);
      const candidate = await measure(page, candidateOrigin);
      expect([
        ...mismatches(reference, candidate),
        ...alignmentProblems(reference, "Next.js"),
        ...alignmentProblems(candidate, "this page"),
      ]).toEqual([]);
    });
  });
}
