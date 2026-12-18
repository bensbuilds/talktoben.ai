/** @vitest-environment jsdom */
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEVTOOLS_OPEN_KEY } from "@/lib/devtools";
import {
  frontendLabel,
  isPhoneDiagram,
  phoneDiagramRoutes,
  readPhoneRoutes,
  knowledgeRoutePoints,
  pythonDropX,
  pythonLabelFitsOnOneLine,
  roundedRoutePath,
  sideForFrontend,
  stackRailX,
  UnderTheHood,
} from "@/components/under-the-hood";

describe("diagram columns", () => {
  it("puts Next.js on the left and Angular on the right", () => {
    expect(sideForFrontend("next")).toBe("left");
    expect(sideForFrontend("angular")).toBe("right");
    expect(frontendLabel("next")).toBe("Next.js");
    expect(frontendLabel("angular")).toBe("Angular");
    expect(stackRailX("left", 400)).toBe(1);
    expect(stackRailX("right", 400)).toBe(399);
    expect(stackRailX("right", 0)).toBe(1);
  });

  it("drops the Python line straight down into S3, left of the column center", () => {
    const go = knowledgeRoutePoints(100, 300, 300, 0, 26, true);
    expect(go.solid).toBe("100,0 100,49");
    expect(go.dashed).toBe("100,30 300,30 300,49");

    const python = knowledgeRoutePoints(100, 300, 260, 0, 26, false);
    expect(python.solid).toBe("260,0 260,30 100,30 100,49");
    expect(python.dashed).toBe("260,30 260,49");
    expect(python.jointY).toBe(30);
    expect(python.tipY).toBe(56);
    expect(pythonLabelFitsOnOneLine(800, 602)).toBe(true);
    expect(pythonLabelFitsOnOneLine(400, 302)).toBe(false);
    expect(pythonDropX(800, 602)).toBe(602);
    expect(pythonDropX(400, 302)).toBe(219);
    expect(pythonDropX(240, 182)).toBe(136);
  });

  it("curves a real corner and leaves a tiny turn sharp", () => {
    expect(roundedRoutePath("")).toBe("");
    expect(roundedRoutePath("0,0")).toBe("");
    expect(roundedRoutePath("0,0 40,0")).toBe("M 0 0 L 40 0");
    expect(roundedRoutePath("0,0 0,0 40,0")).toContain("L 0 0");
    expect(roundedRoutePath("0,0 40,0 40,40")).toContain("Q 40 0");
  });

  it("draws the phone rail into the active backend and forks toward OpenAI and S3", () => {
    const origin = { left: 0, top: 0, width: 360, height: 900 };
    const frontend = { left: 12, top: 40, width: 336, height: 120 };
    const python = { left: 12, top: 520, width: 336, height: 120 };
    const openai = { left: 12, top: 700, width: 160, height: 100 };
    const s3 = { left: 188, top: 700, width: 160, height: 100 };
    const direct = phoneDiagramRoutes(origin, 6, frontend, python, openai, s3);
    expect(direct?.stack.startsWith("348,100")).toBe(true);
    expect(direct?.stack.endsWith("354,556")).toBe(true);
    expect(direct?.stackArrow).toBe("354,551 354,561 347,556");
    expect(direct?.solid.startsWith("348,620")).toBe(true);
    expect(direct?.dashed).toContain("268,");
    expect(direct && direct.timingX > direct.junctionX).toBe(true);
    const straight = phoneDiagramRoutes(origin, 6, frontend, python, openai, s3, true);
    expect(straight?.stack.endsWith("354,580")).toBe(true);
    expect(straight?.stackArrow).toBe("354,575 354,585 347,580");
    expect(straight?.solid).toBe("219,640 219,673 92,673 92,693");
    expect(straight?.dashed).toBe("219,673 219,693");
    expect(straight?.junctionX).toBe(219);
    expect(straight?.timingX).toBe(219);
    expect(straight?.dashedArrowX).toBe(219);
    expect(straight?.straightS3).toBe(true);
    expect(straight?.timingOneLine).toBe(false);

    const go = { left: 12, top: 360, width: 336, height: 110 };
    const around = phoneDiagramRoutes(origin, 6, frontend, go, openai, s3);
    expect(around?.stack.endsWith("354,393")).toBe(true);
    expect(around?.stackArrow).toBe("354,388 354,398 347,393");
    expect(around?.solid.startsWith("348,450")).toBe(true);
    expect(around && around.stackArrowTip < Number(around.solid.split(" ")[0]?.split(",")[1])).toBe(
      true,
    );
    const roomy = phoneDiagramRoutes(origin, 4, frontend, go, openai, s3);
    expect(roomy?.stack.endsWith("355,393")).toBe(true);
    expect(roomy?.stackArrow).toBe("355,388 355,398 348,393");
    expect(roomy?.solid.startsWith("348,450 356,450")).toBe(true);
    const low = { ...go, height: 40 };
    expect(
      phoneDiagramRoutes(origin, 4, frontend, low, openai, s3)?.solid.startsWith("348,384"),
    ).toBe(true);
    const tiny = { ...go, height: 15 };
    expect(
      phoneDiagramRoutes(origin, 4, frontend, tiny, openai, s3)?.solid.startsWith("348,373"),
    ).toBe(true);

    expect(
      phoneDiagramRoutes(origin, 6, { ...frontend, height: 0 }, python, openai, s3),
    ).toBeNull();
    expect(phoneDiagramRoutes(origin, 6, { ...frontend, top: 800 }, python, openai, s3)).toBeNull();
    expect(
      phoneDiagramRoutes(origin, 6, frontend, { ...python, top: 680, height: 40 }, openai, s3),
    ).toBeNull();
  });

  it("reads the phone cards from the diagram and skips them on a wide layout", () => {
    const original = window.matchMedia;
    Reflect.deleteProperty(window, "matchMedia");
    expect(isPhoneDiagram()).toBe(false);
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent() {
        return false;
      },
    })) as typeof window.matchMedia;
    expect(isPhoneDiagram()).toBe(false);
    window.matchMedia = ((query: string) => ({
      matches: query.includes("639"),
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent() {
        return false;
      },
    })) as typeof window.matchMedia;
    expect(isPhoneDiagram()).toBe(true);

    const diagram = document.createElement("div");
    expect(readPhoneRoutes(null, true, "next", "python")).toBeNull();
    expect(readPhoneRoutes(diagram, false, "next", "python")).toBeNull();
    expect(readPhoneRoutes(diagram, true, "next", "python")).toBeNull();

    const place = (name: string, left: number, top: number, width: number, height: number) => {
      const card = document.createElement("div");
      card.dataset.diagramCard = name;
      card.getBoundingClientRect = () =>
        ({
          left,
          top,
          width,
          height,
          right: left + width,
          bottom: top + height,
          x: left,
          y: top,
          toJSON() {
            return {};
          },
        }) as DOMRect;
      diagram.append(card);
    };
    place("next", 12, 40, 336, 120);
    place("python", 12, 520, 336, 120);
    place("openai", 12, 700, 160, 100);
    place("s3", 188, 700, 160, 100);
    diagram.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 360,
        height: 900,
        right: 360,
        bottom: 900,
        x: 0,
        y: 0,
        toJSON() {
          return {};
        },
      }) as DOMRect;
    document.body.append(diagram);
    expect(readPhoneRoutes(diagram, true, "next", "python")?.stack).toContain("348,580");
    diagram.remove();
    window.matchMedia = original;
  });
});

describe("UnderTheHood", () => {
  const frames: FrameRequestCallback[] = [];

  afterEach(() => {
    cleanup();
    frames.length = 0;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function stubDiagramBox(devicePixelRatio: number, width = 400) {
    frames.length = 0;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 8,
      y: 12,
      left: 8,
      top: 12,
      right: 8 + width,
      bottom: 212,
      width,
      height: 200,
      toJSON() {
        return {};
      },
    });
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(200);
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: devicePixelRatio,
    });
    window.ResizeObserver = class {
      constructor(private readonly callback: ResizeObserverCallback) {}
      observe(): void {
        this.callback([], this as unknown as ResizeObserver);
      }
      unobserve(): void {}
      disconnect(): void {}
    };
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  }

  it("draws the active route for Go and Python", () => {
    stubDiagramBox(2);
    const { unmount } = render(<UnderTheHood apiBackend="go" />);
    expect(document.querySelector("svg")).toBeTruthy();
    unmount();

    stubDiagramBox(1, 800);
    const python = render(<UnderTheHood apiBackend="python" />);
    const label = screen.getByText("Startup load · Background refresh");
    const junction = document.querySelector('circle[r="4"]');
    const labelLeft = Number.parseFloat(label.style.left);
    const junctionX = Number.parseFloat(junction?.getAttribute("cx") ?? "0");
    expect(label.className).toContain("translate-x-[12px]");
    expect(label.className).toContain("translate-y-[2px]");
    expect(label.querySelector("br")).toBeNull();
    expect(labelLeft).toBeCloseTo(junctionX, 0);
    expect(junctionX).toBeCloseTo(pythonDropX(800, 800 - (800 - 8) / 4), 0);
    python.unmount();

    stubDiagramBox(1, 240);
    render(<UnderTheHood apiBackend="python" />);
    const wrapped = screen.getByText("Startup load · Background refresh");
    expect(wrapped.className).toContain("translate-x-[12px]");
    expect(wrapped.className).toContain("-translate-y-[calc(50%+4px)]");
    expect(wrapped.querySelector("br")).toBeTruthy();

    stubDiagramBox(0);
    render(<UnderTheHood apiBackend="go" />);
    expect(document.querySelector("svg")).toBeTruthy();
  });

  it("measures again on scroll and cancels a pending frame on unmount", () => {
    stubDiagramBox(1);
    const { unmount } = render(<UnderTheHood apiBackend="go" />);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(frames.length).toBeGreaterThan(0);
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it("opens the developer panel from the diagram", async () => {
    const user = userEvent.setup();
    render(<UnderTheHood apiBackend="go" />);
    await user.click(screen.getByRole("button", { name: /click here/i }));
    expect(window.sessionStorage.getItem(DEVTOOLS_OPEN_KEY)).toBe("open");
  });

  it("reads the page address during server render", () => {
    const html = renderToString(<UnderTheHood apiBackend="go" />);
    expect(html).toContain("talktoben.ai");
  });

  it("links the OpenAPI card to the API reference", () => {
    render(<UnderTheHood apiBackend="go" />);
    const link = screen.getByRole("link", { name: "API reference" });
    expect(link).toHaveAttribute("href", "https://docs.talktoben.ai");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("paints the phone rail when the column is narrow", () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes("639"),
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent() {
        return false;
      },
    })) as typeof window.matchMedia;
    window.ResizeObserver = class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    const boxes: Record<string, { left: number; top: number; width: number; height: number }> = {
      next: { left: 12, top: 40, width: 336, height: 120 },
      go: { left: 12, top: 360, width: 336, height: 110 },
      python: { left: 12, top: 520, width: 336, height: 120 },
      openai: { left: 12, top: 700, width: 160, height: 100 },
      s3: { left: 188, top: 700, width: 160, height: 100 },
    };
    let diagramWidth = 360;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const box = boxes[this.dataset.diagramCard ?? ""] ?? {
        left: 0,
        top: 0,
        width: this.getAttribute("data-region") === "hood-diagram" ? diagramWidth : 360,
        height: 900,
      };
      return {
        ...box,
        right: box.left + box.width,
        bottom: box.top + box.height,
        x: box.left,
        y: box.top,
        toJSON() {
          return {};
        },
      } as DOMRect;
    });
    const phoneLabel = () => document.querySelector("[data-region='hood-diagram'] .sm\\:hidden p");
    try {
      const wrapped = render(<UnderTheHood apiBackend="python" />);
      const paths = [...document.querySelectorAll("[data-region='hood-diagram'] path")].map(
        (path) => path.getAttribute("d") ?? "",
      );
      expect(paths.some((path) => path.includes("348 580"))).toBe(true);
      expect(phoneLabel()?.className).toContain("-translate-y-[calc(50%+4px)]");
      expect(phoneLabel()?.querySelector("br")).toBeTruthy();
      wrapped.unmount();

      diagramWidth = 720;
      const oneLine = render(<UnderTheHood apiBackend="python" />);
      expect(phoneLabel()?.className).toContain("translate-y-[2px]");
      expect(phoneLabel()?.querySelector("br")).toBeNull();
      oneLine.unmount();

      diagramWidth = 360;
      render(<UnderTheHood apiBackend="go" />);
      expect(phoneLabel()?.className).toContain("-translate-y-[calc(100%+6px)]");
      expect(phoneLabel()?.querySelector("br")).toBeNull();
    } finally {
      vi.restoreAllMocks();
      window.matchMedia = original;
    }
  });
});
