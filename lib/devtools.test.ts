/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import * as profile from "@/lib/profile";
import {
  DEVTOOLS_FRONTEND_LABEL,
  DEVTOOLS_OPEN_KEY,
  assignLocation,
  curlForProbe,
  devtoolsProbeId,
  devtoolsProbeRequest,
  devtoolsQueryOpens,
  devtoolsSnapshot,
  hrefForAudience,
  hrefForBackend,
  hrefForFrontend,
  hrefWithUpdates,
  isAbortError,
  isDevtoolsShortcut,
  originForUiFrontend,
  pageHrefForTwinOrigin,
  readDevtoolsOpen,
  runDevtoolsProbe,
  writeDevtoolsOpen,
  type DevtoolsProbeInput,
  type DevtoolsProbeRequest,
  type DevtoolsShortcutEvent,
} from "@/lib/devtools";

const BASE = "https://api.example.test";
const PYTHON = "https://api.python.example.test";

function shortcut(overrides: Partial<DevtoolsShortcutEvent> = {}): DevtoolsShortcutEvent {
  return {
    code: "KeyD",
    ctrlKey: true,
    altKey: true,
    metaKey: false,
    shiftKey: false,
    repeat: false,
    ...overrides,
  };
}

function probeInput(overrides: Partial<DevtoolsProbeInput> = {}): DevtoolsProbeInput {
  return {
    id: "health",
    apiBase: BASE,
    audienceId: "",
    chatMessage: "What is your current tech stack?",
    askQuestion: "How do you test?",
    askReply: "I start with the contract.",
    ...overrides,
  };
}

function parsed(path: string): URL {
  return new URL(path, "https://talktoben.ai");
}

describe("isDevtoolsShortcut", () => {
  it("accepts Ctrl+Alt+D", () => {
    expect(isDevtoolsShortcut(shortcut())).toBe(true);
  });

  it("rejects other chords", () => {
    expect(isDevtoolsShortcut(shortcut({ code: "KeyK" }))).toBe(false);
    expect(isDevtoolsShortcut(shortcut({ ctrlKey: false }))).toBe(false);
    expect(isDevtoolsShortcut(shortcut({ altKey: false }))).toBe(false);
    expect(isDevtoolsShortcut(shortcut({ metaKey: true }))).toBe(false);
    expect(isDevtoolsShortcut(shortcut({ shiftKey: true }))).toBe(false);
    expect(isDevtoolsShortcut(shortcut({ repeat: true }))).toBe(false);
  });
});

describe("devtoolsQueryOpens", () => {
  it("opens only for devtools=1", () => {
    expect(devtoolsQueryOpens("?devtools=1")).toBe(true);
    expect(devtoolsQueryOpens("devtools=1&for=acme")).toBe(true);
    expect(devtoolsQueryOpens("?devtools=0")).toBe(false);
    expect(devtoolsQueryOpens("")).toBe(false);
  });
});

describe("devtools session flag", () => {
  it("reads and writes the open flag", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    };

    expect(readDevtoolsOpen(storage)).toBe(false);
    writeDevtoolsOpen(storage, true);
    expect(store.get(DEVTOOLS_OPEN_KEY)).toBe("open");
    expect(readDevtoolsOpen(storage)).toBe(true);
    writeDevtoolsOpen(storage, false);
    expect(store.has(DEVTOOLS_OPEN_KEY)).toBe(false);
  });

  it("treats a missing store as closed and ignores storage errors", () => {
    expect(readDevtoolsOpen(null)).toBe(false);
    writeDevtoolsOpen(null, true);

    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readDevtoolsOpen(broken)).toBe(false);
    expect(() => writeDevtoolsOpen(broken, true)).not.toThrow();
    expect(() => writeDevtoolsOpen(broken, false)).not.toThrow();
  });
});

describe("href helpers", () => {
  it("sets, clears, and preserves unrelated parts of the URL", () => {
    expect(
      hrefWithUpdates("https://talktoben.ai/embed?theme=dark#chat", { backend: "python" }),
    ).toBe("/embed?theme=dark&backend=python#chat");
    expect(
      hrefWithUpdates("https://talktoben.ai/?backend=python&for=acme", { backend: null }),
    ).toBe("/?for=acme");
    expect(hrefWithUpdates("https://talktoben.ai/?for=acme", { for: "" })).toBe("/");
  });

  it("selects a backend", () => {
    expect(hrefForBackend("https://talktoben.ai/embed?for=acme#top", "python")).toBe(
      "/embed?for=acme&backend=python#top",
    );
    expect(hrefForBackend("https://talktoben.ai/?backend=python", "go")).toBe("/");
    expect(hrefForBackend("https://talktoben.ai/?backend=python&for=acme#x", "python")).toBe(
      "/?backend=python&for=acme#x",
    );
    expect(hrefForBackend("https://python.talktoben.ai/?backend=python", "go")).toBe("/");
  });

  it("writes backend=python even when that API URL is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    expect(
      parsed(hrefForBackend("https://talktoben.ai/", "python")).searchParams.get("backend"),
    ).toBe("python");
    vi.unstubAllEnvs();
  });

  it("normalizes an audience id and rejects a bad slug", () => {
    expect(hrefForAudience("https://talktoben.ai/?backend=go#top", " Acme ")).toBe(
      "/?backend=go&for=acme#top",
    );
    expect(hrefForAudience("https://talktoben.ai/?for=acme", "  ")).toBe("/");
    expect(hrefForAudience("https://talktoben.ai/", "9lives")).toBeNull();
    expect(hrefForAudience("https://talktoben.ai/", "has space")).toBeNull();
  });

  it("maps each UI twin to its production or local origin", () => {
    expect(originForUiFrontend("angular", "https://talktoben.ai/?backend=python")).toBe(
      "https://angular.talktoben.ai",
    );
    expect(originForUiFrontend("next", "https://angular.talktoben.ai/embed")).toBe(
      "https://talktoben.ai",
    );
    expect(originForUiFrontend("angular", "http://127.0.0.1:3000/")).toBe("http://127.0.0.1:4200");
    expect(originForUiFrontend("next", "http://localhost:4200/?for=acme")).toBe(
      "http://localhost:3000",
    );
    expect(originForUiFrontend("next", "not a url")).toBe("https://talktoben.ai");
  });

  it("opens the twin UI with the same path and keeps the panel open", () => {
    expect(hrefForFrontend("https://talktoben.ai/embed?for=acme#chat", "angular")).toBe(
      "https://angular.talktoben.ai/embed?for=acme&devtools=1#chat",
    );
    expect(hrefForFrontend("http://localhost:3000/?backend=python&lang=python", "angular")).toBe(
      "http://localhost:4200/?backend=python&devtools=1",
    );
    expect(hrefForFrontend("https://angular.talktoben.ai/?devtools=1", "next")).toBe(
      "https://talktoben.ai/?devtools=1",
    );
  });
});

describe("devtoolsSnapshot", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("describes the Go API and a normalized audience", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", `${BASE}/`);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    const snapshot = devtoolsSnapshot(
      "Localhost:3000",
      "?for=Acme",
      "http://localhost:3000/?for=Acme",
    );
    expect(snapshot).toMatchObject({
      host: "localhost",
      apiBackend: "go",
      apiBase: BASE,
      apiBaseReady: true,
      audienceId: "acme",
      pythonConfigured: false,
      pythonApiBase: "",
      uiFrontend: "next",
      frontendLabel: DEVTOOLS_FRONTEND_LABEL,
      twinFrontendOrigin: "http://localhost:4200",
    });
  });

  it("uses the local Python API in development when its URL is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    const snapshot = devtoolsSnapshot("localhost", "?backend=python");
    expect(snapshot.pythonConfigured).toBe(true);
    expect(snapshot.pythonApiBase).toBe("http://localhost:8081");
    expect(snapshot.apiBackend).toBe("python");
    expect(snapshot.apiBase).toBe("http://localhost:8081");
  });

  it("describes the Python API when backend and the Python URL are set", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", `${PYTHON}/`);
    const snapshot = devtoolsSnapshot("localhost", "backend=python");
    expect(snapshot.apiBackend).toBe("python");
    expect(snapshot.apiBase).toBe(PYTHON);
    expect(snapshot.pythonConfigured).toBe(true);
    expect(snapshot.audienceId).toBe("");
  });

  it("reports a missing API base instead of throwing", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    const snapshot = devtoolsSnapshot(null, "");
    expect(snapshot.apiBaseReady).toBe(false);
    expect(snapshot.apiBase).toMatch(/NEXT_PUBLIC_API_BASE_URL/);
    expect(snapshot.host).toBe("localhost");
  });

  it("falls back to localhost when the twin origin has no page URL or host", () => {
    expect(pageHrefForTwinOrigin(undefined, "talktoben.ai")).toBe("http://talktoben.ai/");
    expect(pageHrefForTwinOrigin("  ", "")).toBe("http://localhost/");
    expect(pageHrefForTwinOrigin("http://localhost:3000/?for=acme", "")).toBe(
      "http://localhost:3000/?for=acme",
    );
  });

  it("uses a fallback message when the API base resolver throws a non-Error", () => {
    vi.spyOn(profile, "apiBaseUrl").mockImplementation(() => {
      throw "down";
    });
    const snapshot = devtoolsSnapshot("localhost", "");
    expect(snapshot.apiBaseReady).toBe(false);
    expect(snapshot.apiBase).toBe("The API base URL is not configured.");
  });
});

describe("devtoolsProbeId", () => {
  it("accepts known probe ids only", () => {
    expect(devtoolsProbeId("health")).toBe("health");
    expect(devtoolsProbeId("ask-ben")).toBe("ask-ben");
    expect(devtoolsProbeId("nope")).toBeNull();
  });
});

describe("devtoolsProbeRequest", () => {
  it("builds health, profile, chat, and ask-ben requests", () => {
    expect(devtoolsProbeRequest(probeInput())).toEqual({
      id: "health",
      method: "GET",
      url: `${BASE}/health`,
      headers: { Accept: "application/json" },
    });
    expect(devtoolsProbeRequest(probeInput({ id: "profile", apiBase: `${BASE}/` }))?.url).toBe(
      `${BASE}/api/profile`,
    );
    expect(devtoolsProbeRequest(probeInput({ id: "profile", audienceId: "acme" }))?.url).toBe(
      `${BASE}/api/profile?for=acme`,
    );

    const chat = devtoolsProbeRequest(probeInput({ id: "chat", audienceId: "acme" }));
    expect(chat).toMatchObject({
      method: "POST",
      url: `${BASE}/api/chat`,
      headers: { Accept: "text/event-stream", "Content-Type": "application/json" },
    });
    expect(JSON.parse(chat?.body ?? "")).toEqual({
      messages: [{ role: "user", content: "What is your current tech stack?" }],
      audience: "acme",
    });
    expect(JSON.parse(devtoolsProbeRequest(probeInput({ id: "chat" }))?.body ?? "")).toEqual({
      messages: [{ role: "user", content: "What is your current tech stack?" }],
    });

    const ask = devtoolsProbeRequest(probeInput({ id: "ask-ben" }));
    expect(ask?.url).toBe(`${BASE}/api/ask-ben`);
    expect(JSON.parse(ask?.body ?? "")).toEqual({
      question: "How do you test?",
      reply: "I start with the contract.",
    });
  });

  it("returns null when the call cannot be sent", () => {
    expect(devtoolsProbeRequest(probeInput({ apiBase: "" }))).toBeNull();
    expect(devtoolsProbeRequest(probeInput({ apiBase: "ftp://files.example.test" }))).toBeNull();
    expect(devtoolsProbeRequest(probeInput({ id: "chat", chatMessage: "  " }))).toBeNull();
    expect(devtoolsProbeRequest(probeInput({ id: "ask-ben", askQuestion: "" }))).toBeNull();
    expect(devtoolsProbeRequest(probeInput({ id: "ask-ben", askReply: " " }))).toBeNull();
    expect(devtoolsProbeRequest(probeInput({ apiBase: "HTTP://localhost:8080" }))?.url).toBe(
      "HTTP://localhost:8080/health",
    );
  });
});

describe("curlForProbe", () => {
  it("quotes a GET for PowerShell", () => {
    const request = devtoolsProbeRequest(probeInput());
    expect(request).not.toBeNull();
    expect(curlForProbe(request as DevtoolsProbeRequest)).toBe(
      `curl.exe -sS "${BASE}/health" -H "Accept: application/json"`,
    );
  });

  it("single-quotes a JSON body and doubles apostrophes", () => {
    const request = devtoolsProbeRequest(
      probeInput({ id: "chat", chatMessage: "it's live", audienceId: "" }),
    );
    expect(curlForProbe(request as DevtoolsProbeRequest)).toBe(
      `curl.exe -sS -X POST "${BASE}/api/chat" -H "Accept: text/event-stream" -H "Content-Type: application/json" -d '{"messages":[{"role":"user","content":"it''s live"}]}'`,
    );
  });
});

describe("isAbortError", () => {
  it("recognizes an AbortError and ignores other throws", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(isAbortError(abort)).toBe(true);
    expect(isAbortError(new Error("nope"))).toBe(false);
    expect(isAbortError("nope")).toBe(false);
  });
});

describe("runDevtoolsProbe", () => {
  it("pretty-prints JSON and records timing with the default clock", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ status: "ok" }), { status: 200 }),
    );
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl);
    expect(result.ok).toBe(true);
    expect(result.status).toBe(200);
    expect(result.body).toBe('{\n  "status": "ok"\n}');
    expect(result.truncated).toBe(false);
    expect(result.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(result.contentType).toMatch(/text\/plain|application\/json/);
    expect(fetchImpl).toHaveBeenCalledWith(`${BASE}/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
      body: undefined,
      signal: undefined,
      cache: "no-store",
    });
  });

  it("caps a long body and keeps an explicit clock", async () => {
    let tick = 0;
    const fetchImpl = vi.fn(async () => new Response("abcdefghij", { status: 200 }));
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl, {
      now: () => {
        tick += 5;
        return tick;
      },
      maxChars: 4,
    });
    expect(result.body).toBe("abcd\n… truncated");
    expect(result.truncated).toBe(true);
    expect(result.elapsedMs).toBe(5);
  });

  it("labels an empty body and an unreadable content type", async () => {
    const response = new Response(null, { status: 204 });
    vi.spyOn(response.headers, "get").mockReturnValue(null);
    const fetchImpl = vi.fn(async () => response);
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl, {
      maxChars: 100,
    });
    expect(result.body).toBe("(empty body)");
    expect(result.contentType).toBe("");
    expect(result.status).toBe(204);
  });

  it("returns non-JSON text unchanged", async () => {
    const fetchImpl = vi.fn(async () => new Response("  not-json  ", { status: 200 }));
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl);
    expect(result.body).toBe("  not-json  ");
  });

  it("returns a network failure without throwing", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("offline");
    });
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl);
    expect(result).toMatchObject({ ok: false, status: 0, body: "offline", truncated: false });
  });

  it("uses the fallback message when fetch rejects with a non-Error", async () => {
    const fetchImpl = vi.fn(async () => {
      throw "down";
    });
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl);
    expect(result.body).toBe("The request failed.");
  });

  it("rethrows an aborted fetch", async () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    const fetchImpl = vi.fn(async () => {
      throw abort;
    });
    const request = devtoolsProbeRequest(probeInput());
    await expect(runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl)).rejects.toBe(abort);
  });

  it("reports a body that cannot be read", async () => {
    const response = new Response("ok", { status: 502 });
    vi.spyOn(response, "text").mockRejectedValue(new Error("read failed"));
    const fetchImpl = vi.fn(async () => response);
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl);
    expect(result).toMatchObject({ ok: false, status: 502, body: "read failed" });
  });

  it("uses the fallback message when reading the body throws a non-Error", async () => {
    const response = new Response("ok", { status: 200 });
    vi.spyOn(response, "text").mockRejectedValue("bad read");
    const fetchImpl = vi.fn(async () => response);
    const request = devtoolsProbeRequest(probeInput());
    const result = await runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl);
    expect(result.body).toBe("The response could not be read.");
  });

  it("rethrows an abort that happens while reading the body", async () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    const response = new Response("ok", { status: 200 });
    vi.spyOn(response, "text").mockRejectedValue(abort);
    const fetchImpl = vi.fn(async () => response);
    const request = devtoolsProbeRequest(probeInput());
    await expect(runDevtoolsProbe(request as DevtoolsProbeRequest, fetchImpl)).rejects.toBe(abort);
  });
});

describe("assignLocation", () => {
  it("delegates navigation to the provided function", () => {
    const assign = vi.fn();
    assignLocation("/?backend=python", assign);
    expect(assign).toHaveBeenCalledWith("/?backend=python");
  });
});
