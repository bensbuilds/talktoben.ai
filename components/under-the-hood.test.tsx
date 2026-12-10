/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEVTOOLS_OPEN_KEY } from "@/lib/devtools";
import {
  frontendLabel,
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

  it("curves a real corner and leaves a tiny turn sharp", () => {
    expect(roundedRoutePath("")).toBe("");
    expect(roundedRoutePath("0,0")).toBe("");
    expect(roundedRoutePath("0,0 40,0")).toBe("M 0 0 L 40 0");
    expect(roundedRoutePath("0,0 0,0 40,0")).toContain("L 0 0");
    expect(roundedRoutePath("0,0 40,0 40,40")).toContain("Q 40 0");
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

  function stubDiagramBox(devicePixelRatio: number) {
    frames.length = 0;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 8,
      y: 12,
      left: 8,
      top: 12,
      right: 408,
      bottom: 212,
      width: 400,
      height: 200,
      toJSON() {
        return {};
      },
    });
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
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

    stubDiagramBox(1);
    const python = render(<UnderTheHood apiBackend="python" />);
    expect(document.querySelector("svg")).toBeTruthy();
    python.unmount();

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

  it("pins the API reference note and closes it from Escape or an outside click", async () => {
    vi.useFakeTimers();
    const note = "The API reference isn't live yet.";
    try {
      const { unmount } = render(<UnderTheHood apiBackend="go" />);
      const button = screen.getByRole("button", { name: /API reference/ });

      fireEvent.pointerDown(document.body);
      fireEvent.keyDown(document, { key: "Escape" });

      fireEvent.mouseEnter(button);
      expect(screen.getByRole("tooltip")).toHaveTextContent(note);
      fireEvent.mouseLeave(button);
      fireEvent.mouseEnter(button);
      fireEvent.mouseLeave(button);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

      fireEvent.focus(button);
      fireEvent.blur(button);
      fireEvent.click(button);
      fireEvent.mouseLeave(button);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(screen.getByRole("tooltip")).toBeInTheDocument();

      fireEvent.pointerDown(button);
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      fireEvent.keyDown(document, { key: "a" });
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

      fireEvent.click(button);
      fireEvent.pointerDown(document.body);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

      fireEvent.click(button);
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
      fireEvent.mouseEnter(screen.getByRole("tooltip"));
      fireEvent.mouseLeave(screen.getByRole("tooltip"));
      fireEvent.click(button);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

      fireEvent.mouseEnter(button);
      fireEvent.mouseLeave(button);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});
