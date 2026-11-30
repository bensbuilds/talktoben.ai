/** @vitest-environment jsdom */
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyHostTheme,
  notifyThemeListeners,
  subscribeThemeListeners,
  ThemeBridge,
} from "@/components/theme-bridge";

describe("theme-bridge helpers", () => {
  afterEach(() => {
    cleanup();
    document.documentElement.className = "";
  });

  it("notifies subscribers and applies host themes without writing storage", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeThemeListeners(listener);

    applyHostTheme("light");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("talktoben-theme")).toBeNull();

    notifyThemeListeners();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    notifyThemeListeners();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("ThemeBridge", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    window.localStorage.clear();
    window.history.replaceState(null, "", "/?theme=light");
  });

  afterEach(() => {
    cleanup();
  });

  it("applies ?theme= on mount and reacts to parent postMessage", () => {
    render(<ThemeBridge />);
    expect(document.documentElement.classList.contains("light")).toBe(true);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "talktoben:set-theme", theme: "dark" },
      }),
    );
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("ignores unrelated postMessage payloads", () => {
    render(<ThemeBridge />);
    window.dispatchEvent(new MessageEvent("message", { data: { type: "other", theme: "dark" } }));
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });
});
