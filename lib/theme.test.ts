import { afterEach, describe, expect, it, vi } from "vitest";
import {
  THEME_BOOT_SCRIPT,
  THEME_MESSAGE_TYPE,
  THEME_STORAGE_KEY,
  applyThemeClass,
  isThemeMessage,
  parseTheme,
  persistTheme,
  clearThemeSearchParam,
  resolveActiveTheme,
  themeFromSearch,
  themeFromStorage,
} from "@/lib/theme";

describe("parseTheme", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["Light", null],
    ["", null],
    [null, null],
    [1, null],
  ] as const)("maps %j to %j", (input, expected) => {
    expect(parseTheme(input)).toBe(expected);
  });
});

describe("themeFromSearch", () => {
  it("reads theme from a query string", () => {
    expect(themeFromSearch("?for=seesaw&theme=light")).toBe("light");
    expect(themeFromSearch("theme=dark")).toBe("dark");
  });

  it("returns null when missing or invalid", () => {
    expect(themeFromSearch("")).toBeNull();
    expect(themeFromSearch("?theme=blue")).toBeNull();
  });
});

describe("resolveActiveTheme", () => {
  it("prefers the query string over storage", () => {
    expect(resolveActiveTheme("?theme=light", { getItem: () => "dark" })).toBe("light");
  });

  it("falls back to storage when the query is absent", () => {
    expect(resolveActiveTheme("", { getItem: () => "light" })).toBe("light");
  });
});

describe("clearThemeSearchParam", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("removes theme and keeps other params", () => {
    const replaceState = vi.fn();
    clearThemeSearchParam(
      { pathname: "/", search: "?for=seesaw&theme=light", hash: "" },
      { replaceState },
    );
    expect(replaceState).toHaveBeenCalledWith(null, "", "/?for=seesaw");
  });

  it("accepts search without a leading question mark", () => {
    const replaceState = vi.fn();
    clearThemeSearchParam(
      { pathname: "/", search: "theme=light", hash: "" },
      { replaceState },
    );
    expect(replaceState).toHaveBeenCalledWith(null, "", "/");
  });

  it("no-ops when theme is absent", () => {
    const replaceState = vi.fn();
    clearThemeSearchParam({ pathname: "/", search: "?for=seesaw", hash: "" }, { replaceState });
    expect(replaceState).not.toHaveBeenCalled();
  });

  it("uses window.location and history by default", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("window", {
      location: { pathname: "/embed", search: "?theme=dark", hash: "#x" },
      history: { replaceState },
    });
    clearThemeSearchParam();
    expect(replaceState).toHaveBeenCalledWith(null, "", "/embed#x");
  });

  it("no-ops when window is unavailable", () => {
    vi.stubGlobal("window", undefined);
    expect(() => clearThemeSearchParam()).not.toThrow();
  });
});

describe("themeFromStorage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults to dark", () => {
    expect(themeFromStorage({ getItem: () => null })).toBe("dark");
  });

  it("reads light from storage", () => {
    expect(themeFromStorage({ getItem: () => "light" })).toBe("light");
  });

  it("uses global localStorage when no store is passed", () => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === THEME_STORAGE_KEY ? "light" : null),
    });
    expect(themeFromStorage()).toBe("light");
  });

  it("defaults to dark when localStorage is unavailable", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(themeFromStorage(null)).toBe("dark");
  });

  it("treats storage errors as dark", () => {
    expect(
      themeFromStorage({
        getItem: () => {
          throw new Error("blocked");
        },
      }),
    ).toBe("dark");
  });
});

function fakeRoot() {
  const classes = new Set<string>();
  return {
    classList: {
      toggle(name: string, force?: boolean) {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains(name: string) {
        return classes.has(name);
      },
    },
  } as unknown as Element;
}

describe("applyThemeClass", () => {
  it("toggles dark and light classes", () => {
    const root = fakeRoot();
    applyThemeClass("light", root);
    expect(root.classList.contains("light")).toBe(true);
    expect(root.classList.contains("dark")).toBe(false);
    applyThemeClass("dark", root);
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.classList.contains("light")).toBe(false);
  });
});

describe("persistTheme", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes storage and applies classes", () => {
    const setItem = vi.fn();
    const root = fakeRoot();
    vi.stubGlobal("document", { documentElement: root });
    persistTheme("light", { setItem });
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "light");
    expect(root.classList.contains("light")).toBe(true);
  });

  it("swallows storage write errors and still applies when document exists", () => {
    const root = fakeRoot();
    vi.stubGlobal("document", { documentElement: root });
    persistTheme("dark", {
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(root.classList.contains("dark")).toBe(true);
  });

  it("skips class apply when document is undefined", () => {
    vi.stubGlobal("document", undefined);
    expect(() => persistTheme("light", { setItem: vi.fn() })).not.toThrow();
  });

  it("uses global localStorage when no store is passed", () => {
    const setItem = vi.fn();
    const root = fakeRoot();
    vi.stubGlobal("localStorage", { setItem });
    vi.stubGlobal("document", { documentElement: root });
    persistTheme("light");
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "light");
  });

  it("skips write when neither store nor localStorage is available", () => {
    const root = fakeRoot();
    vi.stubGlobal("localStorage", undefined);
    vi.stubGlobal("document", { documentElement: root });
    expect(() => persistTheme("light", null)).not.toThrow();
    expect(root.classList.contains("light")).toBe(true);
  });
});

describe("isThemeMessage", () => {
  it("accepts a valid parent message", () => {
    expect(isThemeMessage({ type: THEME_MESSAGE_TYPE, theme: "light" })).toBe(true);
  });

  it("rejects other payloads", () => {
    expect(isThemeMessage(null)).toBe(false);
    expect(isThemeMessage({ type: THEME_MESSAGE_TYPE, theme: "nope" })).toBe(false);
    expect(isThemeMessage({ type: "other", theme: "dark" })).toBe(false);
  });
});

describe("THEME_BOOT_SCRIPT", () => {
  it("mentions the storage key and theme query", () => {
    expect(THEME_BOOT_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_BOOT_SCRIPT).toContain("theme");
  });
});
