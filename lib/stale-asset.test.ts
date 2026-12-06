import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  STALE_ASSET_BOOT_SCRIPT,
  STALE_ASSET_MARKERS,
  STALE_ASSET_RELOAD_KEY,
  clearStaleAssetReload,
  isStaleAssetError,
  reloadPage,
  reloadStaleAsset,
} from "@/lib/stale-asset";

const CHUNK_URL = "https://talktoben.ai/_next/static/chunks/missing.js";

function memoryStorage(initial?: Record<string, string>) {
  const data = new Map(Object.entries(initial ?? {}));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

describe("isStaleAssetError", () => {
  it("matches a static URL and each later marker", () => {
    expect(isStaleAssetError(CHUNK_URL)).toBe(true);
    expect(isStaleAssetError("Importing a module script failed")).toBe(true);
  });

  it("matches a ChunkLoadError by name and a chunk message by text", () => {
    const named = new Error("missing");
    named.name = "ChunkLoadError";
    expect(isStaleAssetError(named)).toBe(true);
    expect(isStaleAssetError(new Error("Loading chunk 12 failed"))).toBe(true);
    expect(isStaleAssetError(new Error("Failed to fetch dynamically imported module"))).toBe(true);
  });

  it("ignores other failures", () => {
    expect(isStaleAssetError("resize observer")).toBe(false);
    expect(isStaleAssetError(new Error("profile failed"))).toBe(false);
    expect(isStaleAssetError(null)).toBe(false);
    expect(isStaleAssetError(1)).toBe(false);
  });
});

describe("reloadStaleAsset", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reloads once and records the flag", () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    expect(reloadStaleAsset(CHUNK_URL, storage, reload)).toBe(true);
    expect(storage.data.get(STALE_ASSET_RELOAD_KEY)).toBe("1");
    expect(reload).toHaveBeenCalledOnce();
    expect(reloadStaleAsset(CHUNK_URL, storage, reload)).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("uses sessionStorage and location when no substitutes are passed", () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    vi.stubGlobal("sessionStorage", storage);
    vi.stubGlobal("location", { reload });
    expect(reloadStaleAsset(CHUNK_URL)).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("does nothing for an unrelated error", () => {
    const reload = vi.fn();
    expect(reloadStaleAsset(new Error("nope"), memoryStorage(), reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does nothing when storage or reload is unavailable", () => {
    vi.stubGlobal("sessionStorage", undefined);
    expect(reloadStaleAsset(CHUNK_URL)).toBe(false);
    expect(reloadStaleAsset(CHUNK_URL, memoryStorage())).toBe(false);
    const reload = vi.fn();
    expect(reloadStaleAsset(CHUNK_URL, null, reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does nothing when storage throws", () => {
    const reload = vi.fn();
    expect(
      reloadStaleAsset(
        CHUNK_URL,
        {
          getItem: () => {
            throw new Error("blocked");
          },
          setItem: () => {},
        },
        reload,
      ),
    ).toBe(false);
    expect(
      reloadStaleAsset(
        CHUNK_URL,
        {
          getItem: () => null,
          setItem: () => {
            throw new Error("blocked");
          },
        },
        reload,
      ),
    ).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("reloadPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reloads with the provided function or location", () => {
    const reload = vi.fn();
    reloadPage(reload);
    expect(reload).toHaveBeenCalledOnce();

    const fromLocation = vi.fn();
    vi.stubGlobal("location", { reload: fromLocation });
    reloadPage();
    expect(fromLocation).toHaveBeenCalledOnce();
  });

  it("does nothing when there is no location", () => {
    expect(() => reloadPage()).not.toThrow();
  });
});

describe("clearStaleAssetReload", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("removes the flag", () => {
    const storage = memoryStorage({ [STALE_ASSET_RELOAD_KEY]: "1" });
    clearStaleAssetReload(storage);
    expect(storage.data.has(STALE_ASSET_RELOAD_KEY)).toBe(false);
  });

  it("uses sessionStorage when no substitute is passed", () => {
    const storage = memoryStorage({ [STALE_ASSET_RELOAD_KEY]: "1" });
    vi.stubGlobal("sessionStorage", storage);
    clearStaleAssetReload();
    expect(storage.data.has(STALE_ASSET_RELOAD_KEY)).toBe(false);
  });

  it("ignores missing storage and a throwing remove", () => {
    vi.stubGlobal("sessionStorage", undefined);
    clearStaleAssetReload();
    clearStaleAssetReload(null);
    expect(() =>
      clearStaleAssetReload({
        removeItem: () => {
          throw new Error("blocked");
        },
      }),
    ).not.toThrow();
  });
});

describe("STALE_ASSET_BOOT_SCRIPT", () => {
  type Listener = (event: Record<string, unknown>) => void;

  function install() {
    const listeners = new Map<string, Listener[]>();
    const storage = memoryStorage();
    let reloaded = 0;
    const context = {
      sessionStorage: storage,
      location: {
        reload: () => {
          reloaded += 1;
        },
      },
      window: {
        addEventListener: (type: string, listener: Listener) => {
          const list = listeners.get(type) ?? [];
          list.push(listener);
          listeners.set(type, list);
        },
      },
    };
    runInNewContext(STALE_ASSET_BOOT_SCRIPT, context);
    return {
      storage,
      fire(type: string, event: Record<string, unknown>) {
        for (const listener of listeners.get(type) ?? []) {
          listener(event);
        }
      },
      reloadCount: () => reloaded,
    };
  }

  it("reloads once when a static script fails, then stops", () => {
    const page = install();
    page.fire("error", { target: { src: CHUNK_URL } });
    page.fire("error", { target: { src: CHUNK_URL } });
    expect(page.reloadCount()).toBe(1);
    expect(page.storage.data.get(STALE_ASSET_RELOAD_KEY)).toBe("1");
  });

  it("reloads for a stylesheet and a chunk rejection", () => {
    const stylesheet = install();
    stylesheet.fire("error", {
      target: { href: "https://talktoben.ai/_next/static/chunks/app.css" },
    });
    expect(stylesheet.reloadCount()).toBe(1);

    const rejected = install();
    rejected.fire("unhandledrejection", {
      reason: { name: "ChunkLoadError", message: "Loading chunk 4 failed" },
    });
    expect(rejected.reloadCount()).toBe(1);
  });

  it("ignores unrelated errors and a string rejection that is not a chunk", () => {
    const page = install();
    page.fire("error", { message: "Script error.", target: {} });
    page.fire("unhandledrejection", { reason: "profile failed" });
    page.fire("error", { message: 1 });
    expect(page.reloadCount()).toBe(0);
  });

  it("clears the flag after a successful load and keeps it when a reload is in flight", () => {
    const loaded = install();
    loaded.storage.setItem(STALE_ASSET_RELOAD_KEY, "1");
    loaded.fire("load", {});
    expect(loaded.storage.data.has(STALE_ASSET_RELOAD_KEY)).toBe(false);

    const reloading = install();
    reloading.fire("error", { target: { src: CHUNK_URL } });
    reloading.fire("load", {});
    expect(reloading.storage.data.get(STALE_ASSET_RELOAD_KEY)).toBe("1");
  });

  it("does not reload when storage throws", () => {
    const listeners = new Map<string, Array<(event: Record<string, unknown>) => void>>();
    let reloaded = 0;
    runInNewContext(STALE_ASSET_BOOT_SCRIPT, {
      sessionStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {},
        removeItem: () => {
          throw new Error("blocked");
        },
      },
      location: {
        reload: () => {
          reloaded += 1;
        },
      },
      window: {
        addEventListener: (type: string, listener: (event: Record<string, unknown>) => void) => {
          const list = listeners.get(type) ?? [];
          list.push(listener);
          listeners.set(type, list);
        },
      },
    });
    for (const listener of listeners.get("error") ?? []) {
      listener({ target: { src: CHUNK_URL } });
    }
    for (const listener of listeners.get("load") ?? []) {
      listener({});
    }
    expect(reloaded).toBe(0);
    expect(STALE_ASSET_MARKERS.length).toBeGreaterThan(0);
  });
});
