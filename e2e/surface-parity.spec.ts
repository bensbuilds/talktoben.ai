import type { Page } from "@playwright/test";
import { expect, test } from "./browser";
import { PIXEL_TOLERANCE } from "./pixel-tolerance";

/** Next.js is the reference. PLAYWRIGHT_BASE_URL is the other frontend. */
const referenceOrigin = "http://127.0.0.1:3100";
const candidateOrigin = process.env.PLAYWRIGHT_BASE_URL ?? referenceOrigin;

const HOOD_REGIONS = [
  "hood-diagram",
  "hood-lane-frontend",
  "hood-lane-backend",
  "hood-lane-ai",
  "hood-openapi",
  "hood-tech",
  "hood-practices",
  "hood-extras",
  "hood-source",
] as const;

const DEVTOOLS_REGIONS = [
  "devtools-header",
  "devtools-stack",
  "devtools-audience",
  "devtools-api",
  "devtools-source",
] as const;

type Box = { x: number; y: number; width: number; height: number };

type Region = { name: string; count: number; hidden: boolean; box: Box | null };

type TypeStyle = {
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
  color: string;
};

type EdgeStyle = {
  paddingTop: string;
  paddingRight: string;
  paddingBottom: string;
  paddingLeft: string;
  borderRadius: string;
};

type HoodSnapshot = {
  root: Box;
  regions: Region[];
  text: string;
  whoisben: string;
  title: TypeStyle;
  architecture: TypeStyle;
  section: TypeStyle;
  lane: TypeStyle;
  diagram: EdgeStyle;
  card: EdgeStyle;
  contract: EdgeStyle;
};

type DevtoolsSnapshot = {
  root: Box;
  regions: Region[];
  backgroundColor: string;
  header: EdgeStyle;
  close: { width: string; height: string; borderRadius: string };
  option: EdgeStyle;
  field: { height: string; borderRadius: string };
};

/**
 * The active frontend, its switch label, and the badge word are supposed to differ.
 * Everything else in the section is shared copy.
 */
function normalizeHoodText(text: string): string {
  return text
    .replace(
      /Active stack: (?:Next\.js|Angular) → (?:Go|Python)/g,
      "Active stack: FRONTEND → BACKEND",
    )
    .replace(/Stay on Next\.js frontend|Open Next\.js frontend/g, "NEXT_SWITCH")
    .replace(/Stay on Angular frontend|Open Angular frontend/g, "ANGULAR_SWITCH")
    .replace(/(?:Active|Switch)(?![a-z])/g, "BADGE")
    .replace(/\s+/g, "");
}

function normalizeWhoisben(href: string): string {
  return href.replace(/([?&])frontend=(?:next|angular)\b/, "$1frontend=FRONTEND");
}

function mismatches(reference: Region[], candidate: Region[]): string[] {
  const problems: string[] = [];
  const names = [...new Set([...reference, ...candidate].map((region) => region.name))].sort();
  for (const name of names) {
    const ref = reference.find((region) => region.name === name);
    const cand = candidate.find((region) => region.name === name);
    if (!ref || !cand || ref.count !== 1 || cand.count !== 1) {
      problems.push(`${name}: Next.js has ${ref?.count ?? 0}, this page has ${cand?.count ?? 0}`);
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
    // The source line names this frontend's repo, so it may wrap on a phone.
    const fields =
      name === "devtools-source"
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

function boxDelta(reference: Box, candidate: Box, label: string): string[] {
  const parts = (["x", "y", "width", "height"] as const).flatMap((field) => {
    const delta = candidate[field] - reference[field];
    if (Math.abs(delta) <= PIXEL_TOLERANCE) {
      return [];
    }
    const sign = delta > 0 ? "+" : "";
    return [`${field} ${reference[field]}→${candidate[field]} (${sign}${delta})`];
  });
  return parts.length > 0 ? [`${label}: ${parts.join(", ")}`] : [];
}

async function readHood(page: Page, origin: string): Promise<HoodSnapshot> {
  await page.goto(`${origin}/`);
  await page.evaluate(() => document.fonts.ready);
  const hood = page.locator("#under-the-hood");
  await expect(hood).toBeVisible();
  // The timing label is inserted after the route is measured. Wait for it so two
  // loads of the same page don't disagree about the section copy.
  await expect(
    hood.getByText("Startup load · Background refresh", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  const whoisben = hood.locator('a[href*="whoisben.dev"]');
  await expect(whoisben).toHaveAttribute("href", /[?&]theme=/);
  const href = (await whoisben.getAttribute("href")) ?? "";
  const snapshot = await hood.evaluate(
    (root, names) => {
      const styleOf = (element: Element | null) => {
        if (!element) {
          throw new Error("Under the Hood is missing a measured heading");
        }
        const style = getComputedStyle(element);
        return {
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
          color: style.color,
        };
      };
      const edgesOf = (element: Element | null) => {
        if (!element) {
          throw new Error("Under the Hood is missing a measured region");
        }
        const style = getComputedStyle(element);
        return {
          paddingTop: style.paddingTop,
          paddingRight: style.paddingRight,
          paddingBottom: style.paddingBottom,
          paddingLeft: style.paddingLeft,
          borderRadius: style.borderTopLeftRadius,
        };
      };
      const rootRect = root.getBoundingClientRect();
      const elements = [...root.querySelectorAll("[data-region]")];
      const regions = names.map((name) => {
        const matches = elements.filter((element) => element.getAttribute("data-region") === name);
        if (matches.length !== 1) {
          return { name, count: matches.length, hidden: false, box: null };
        }
        const element = matches[0];
        if (!element) {
          return { name, count: 0, hidden: false, box: null };
        }
        const style = getComputedStyle(element);
        const hidden =
          style.display === "none" ||
          style.visibility === "hidden" ||
          (typeof element.checkVisibility === "function" &&
            !element.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }));
        const rect = element.getBoundingClientRect();
        return {
          name,
          count: 1,
          hidden,
          box: hidden
            ? null
            : {
                x: Math.round(rect.x - rootRect.x),
                y: Math.round(rect.y - rootRect.y),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              },
        };
      });
      const lane = root.querySelector("[data-region='hood-lane-frontend']");
      return {
        root: {
          x: Math.round(rootRect.x),
          y: Math.round(rootRect.y),
          width: Math.round(rootRect.width),
          height: Math.round(rootRect.height),
        },
        regions,
        text: root.textContent ?? "",
        title: styleOf(root.querySelector("h2")),
        architecture: styleOf(root.querySelector("figcaption")),
        section: styleOf(root.querySelector("h3")),
        lane: styleOf(lane?.querySelector("p") ?? null),
        diagram: edgesOf(root.querySelector("[data-region='hood-diagram']")),
        card: edgesOf(lane?.querySelector(":scope > div > div") ?? null),
        contract: edgesOf(root.querySelector("[data-region='hood-openapi']")),
      };
    },
    [...HOOD_REGIONS],
  );
  return { ...snapshot, whoisben: href };
}

async function readDevtools(page: Page, origin: string): Promise<DevtoolsSnapshot> {
  await page.goto(`${origin}/?devtools=1`);
  await page.evaluate(() => document.fonts.ready);
  const panel = page.locator("[data-region='devtools-panel']");
  await expect(panel).toBeVisible();
  return panel.evaluate(
    (root, names) => {
      const edgesOf = (element: Element) => {
        const style = getComputedStyle(element);
        return {
          paddingTop: style.paddingTop,
          paddingRight: style.paddingRight,
          paddingBottom: style.paddingBottom,
          paddingLeft: style.paddingLeft,
          borderRadius: style.borderTopLeftRadius,
        };
      };
      const rootRect = root.getBoundingClientRect();
      const elements = [...root.querySelectorAll("[data-region]")];
      const regions = names.map((name) => {
        const matches = elements.filter((element) => element.getAttribute("data-region") === name);
        if (matches.length !== 1) {
          return { name, count: matches.length, hidden: false, box: null };
        }
        const element = matches[0];
        if (!element) {
          return { name, count: 0, hidden: false, box: null };
        }
        const style = getComputedStyle(element);
        const hidden =
          style.display === "none" ||
          style.visibility === "hidden" ||
          (typeof element.checkVisibility === "function" &&
            !element.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }));
        const rect = element.getBoundingClientRect();
        return {
          name,
          count: 1,
          hidden,
          box: hidden
            ? null
            : {
                x: Math.round(rect.x - rootRect.x),
                y: Math.round(rect.y - rootRect.y),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              },
        };
      });
      const close = root.querySelector("#devtools-close");
      const option = root.querySelector("[aria-pressed='true']");
      const field = root.querySelector("#devtools-audience-id");
      if (!close || !option || !field) {
        throw new Error(
          "Developer tools is missing its close control, active option, or audience field",
        );
      }
      const closeBox = close.getBoundingClientRect();
      const panelStyle = getComputedStyle(root);
      const fieldStyle = getComputedStyle(field);
      return {
        root: {
          x: Math.round(rootRect.x),
          y: Math.round(rootRect.y),
          width: Math.round(rootRect.width),
          height: Math.round(rootRect.height),
        },
        regions,
        backgroundColor: panelStyle.backgroundColor,
        header: edgesOf(root.querySelector("[data-region='devtools-header']") ?? root),
        close: {
          width: `${Math.round(closeBox.width)}px`,
          height: `${Math.round(closeBox.height)}px`,
          borderRadius: getComputedStyle(close).borderTopLeftRadius,
        },
        option: edgesOf(option),
        field: { height: fieldStyle.height, borderRadius: fieldStyle.borderTopLeftRadius },
      };
    },
    [...DEVTOOLS_REGIONS],
  );
}

for (const [name, viewport] of [
  ["desktop", { width: 1280, height: 800 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });

    test("matches Under the Hood layout and type", async ({ page }) => {
      const reference = await readHood(page, referenceOrigin);
      const candidate = await readHood(page, candidateOrigin);
      expect([
        ...boxDelta(reference.root, candidate.root, "under-the-hood"),
        ...mismatches(reference.regions, candidate.regions),
      ]).toEqual([]);
      expect(reference.regions.map((region) => region.name)).toEqual([...HOOD_REGIONS]);
      expect(candidate.title).toEqual(reference.title);
      expect(candidate.architecture).toEqual(reference.architecture);
      expect(candidate.section).toEqual(reference.section);
      expect(candidate.lane).toEqual(reference.lane);
      expect(candidate.diagram).toEqual(reference.diagram);
      expect(candidate.card).toEqual(reference.card);
      expect(candidate.contract).toEqual(reference.contract);

      const titleSize = name === "desktop" ? "30px" : "24px";
      const titleLine = name === "desktop" ? "36px" : "32px";
      expect(reference.title).toMatchObject({
        fontSize: titleSize,
        fontWeight: "600",
        lineHeight: titleLine,
      });
      expect(reference.architecture).toMatchObject({ fontSize: "16px", fontWeight: "600" });
      expect(reference.section).toMatchObject({ fontSize: "16px", fontWeight: "600" });
      expect(reference.lane).toMatchObject({ fontSize: "10.4px", fontWeight: "500" });
      expect(reference.diagram.paddingTop).toBe(name === "desktop" ? "16px" : "12px");
      expect(reference.card.paddingTop).toBe("10px");
      expect(reference.contract).toMatchObject({ paddingTop: "10px", paddingLeft: "12px" });
    });

    test("matches the open developer panel", async ({ page }) => {
      const reference = await readDevtools(page, referenceOrigin);
      const candidate = await readDevtools(page, candidateOrigin);
      expect([
        ...boxDelta(reference.root, candidate.root, "devtools-panel"),
        ...mismatches(reference.regions, candidate.regions),
      ]).toEqual([]);
      expect(reference.regions.map((region) => region.name)).toEqual([...DEVTOOLS_REGIONS]);
      expect(candidate.backgroundColor).toBe(reference.backgroundColor);
      expect(candidate.header).toEqual(reference.header);
      expect(candidate.close).toEqual(reference.close);
      expect(candidate.option).toEqual(reference.option);
      expect(candidate.field).toEqual(reference.field);

      expect(reference.root).toMatchObject({
        y: 0,
        width: name === "desktop" ? 448 : 390,
        height: viewport.height,
      });
      expect(reference.header).toMatchObject({ paddingTop: "12px", paddingLeft: "16px" });
      expect(reference.close).toMatchObject({ width: "32px", height: "32px" });
      expect(reference.option).toMatchObject({ paddingTop: "10px", paddingLeft: "12px" });
      expect(reference.field.height).toBe("32px");
      expect(reference.field.borderRadius).toBe(reference.close.borderRadius);
      expect(reference.option.borderRadius).not.toBe(reference.field.borderRadius);
    });
  });
}

test("matches Under the Hood copy", async ({ page }) => {
  const reference = await readHood(page, referenceOrigin);
  const candidate = await readHood(page, candidateOrigin);
  expect(normalizeHoodText(candidate.text)).toBe(normalizeHoodText(reference.text));
  expect(normalizeWhoisben(candidate.whoisben)).toBe(normalizeWhoisben(reference.whoisben));
  expect(reference.whoisben).toMatch(/[?&]frontend=next\b/);
  expect(candidate.whoisben).toMatch(/[?&]frontend=(?:next|angular)\b/);
});
