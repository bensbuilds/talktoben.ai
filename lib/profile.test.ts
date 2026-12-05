import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiBackendFromSearch,
  apiBaseUrl,
  pythonApiBaseUrl,
  CANONICAL_SITE_HOST,
  disclosureFallback,
  embedOpeningMessage,
  getProfile,
  loadChatProfile,
  moreStarters,
  normalizeAudienceId,
  openingMessageFallback,
  parseChatSearchParams,
  type Profile,
  profileFallback,
  resolveApiBackend,
  resolveRequestHost,
  siteHostForBackend,
  startersFallback,
  unavailableProfile,
} from "@/lib/profile";

const BASE = "https://api.example.test";

/** Synthetic fixture — no real bio or contact data. */
function fixtureProfile(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "Test Person",
    displayName: "Tester",
    headline: "Fixture Engineer",
    location: "Nowhere",
    summary: "Fixture summary.",
    photoUrl: "/images/fixture.jpg",
    disclosure: "Fixture disclosure.",
    placeholder: false,
    focusAreas: [{ title: "Area", detail: "Detail" }],
    skills: ["skill-a", "skill-b"],
    starters: ["Starter one?"],
    openingMessage: "Hello from the fixture.",
    links: {
      email: "fixture@example.invalid",
      linkedin: "https://linkedin.example.invalid/in/fixture",
      github: "https://github.example.invalid/fixture",
      phone: "",
      website: "https://fixture.example.invalid",
    },
    ...overrides,
  };
}

function project(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "site",
    name: "Site",
    url: "https://example.invalid",
    summary: "Summary",
    ...overrides,
  };
}

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

describe("static fallbacks", () => {
  it("exposes fallback copy and prompts", () => {
    expect(disclosureFallback).toMatch(/AI representation/);
    expect(openingMessageFallback.length).toBeGreaterThan(0);
    expect(embedOpeningMessage).not.toMatch(/starter/i);
    expect(embedOpeningMessage).not.toMatch(/About Me/i);
    expect(startersFallback.length).toBeGreaterThan(0);
    expect(moreStarters.length).toBeGreaterThan(0);
  });

  it("keeps private contact details out of the offline profile", () => {
    expect(profileFallback.links.email).toBe("");
    expect(profileFallback.links.phone).toBe("");
    expect(profileFallback.placeholder).toBe(true);
  });
});

describe("unavailableProfile", () => {
  it("uses the message as the summary", () => {
    const profile = unavailableProfile("API down");
    expect(profile.summary).toBe("API down");
    expect(profile.name).toBe(profileFallback.name);
  });

  it("keeps the fallback summary for an empty message", () => {
    expect(unavailableProfile("").summary).toBe(profileFallback.summary);
  });
});

describe("apiBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the configured URL without a trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", `${BASE}/`);
    expect(apiBaseUrl()).toBe(BASE);
  });

  it("returns the configured URL as-is when no trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    expect(apiBaseUrl()).toBe(BASE);
  });

  it("defaults to localhost in development", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(apiBaseUrl()).toBe("http://localhost:8080");
  });

  it("throws outside development when unset", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => apiBaseUrl()).toThrow("NEXT_PUBLIC_API_BASE_URL is required");
  });

  it("treats an undefined variable like an empty one", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined);
    vi.stubEnv("NODE_ENV", "test");
    expect(() => apiBaseUrl()).toThrow();
  });

  it("uses the Python API origin on python.talktoben.ai", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai/");
    expect(apiBaseUrl("python.talktoben.ai")).toBe("https://api.python.talktoben.ai");
  });

  it("falls back to Go when Python URL is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(apiBaseUrl("python.talktoben.ai")).toBe(BASE);
  });

  it("uses localhost:8081 for Python in development when the URL is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(pythonApiBaseUrl()).toBe("http://localhost:8081");
    expect(resolveApiBackend("localhost", "?backend=python")).toBe("python");
    expect(apiBaseUrl("localhost", "?backend=python")).toBe("http://localhost:8081");
  });

  it("defaults Python when the variable is missing in development", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", undefined);
    vi.stubEnv("NODE_ENV", "development");
    expect(pythonApiBaseUrl()).toBe("http://localhost:8081");
  });

  it("reads ?backend= from window.location.search in the browser", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    vi.stubGlobal("window", { location: { search: "?backend=python", hostname: "localhost" } });
    expect(apiBaseUrl("localhost")).toBe("https://api.python.talktoben.ai");
    vi.unstubAllGlobals();
  });
});

describe("resolveRequestHost", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("strips a port and lowercases", () => {
    expect(resolveRequestHost("Python.TalkToBen.ai:443")).toBe("python.talktoben.ai");
  });

  it("returns empty for blank input without window", () => {
    expect(resolveRequestHost(null)).toBe("");
    expect(resolveRequestHost("")).toBe("");
  });

  it("falls back to window.location.hostname in the browser", () => {
    vi.stubGlobal("window", { location: { hostname: "Python.TalkToBen.ai" } });
    expect(resolveRequestHost()).toBe("python.talktoben.ai");
  });
});

describe("resolveApiBackend", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to Go", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(resolveApiBackend("talktoben.ai")).toBe("go");
  });

  it("returns python on the hiring host when the Python URL is set", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(resolveApiBackend("python.talktoben.ai")).toBe("python");
  });

  it("stays on Go when the Python URL is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(resolveApiBackend("python.talktoben.ai")).toBe("go");
  });

  it("honors ?backend= over the request host and still accepts ?lang=", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(resolveApiBackend("talktoben.ai", "?backend=python")).toBe("python");
    expect(resolveApiBackend("talktoben.ai", "?lang=python")).toBe("python");
    expect(resolveApiBackend("python.talktoben.ai", "?backend=go")).toBe("go");
  });
});

describe("apiBackendFromSearch", () => {
  it("reads backend, then the older lang name", () => {
    expect(apiBackendFromSearch("?backend=python&for=seesaw")).toBe("python");
    expect(apiBackendFromSearch("lang=go")).toBe("go");
    expect(apiBackendFromSearch("?backend=python&lang=go")).toBe("python");
  });

  it("returns null for missing or unknown values", () => {
    expect(apiBackendFromSearch("")).toBeNull();
    expect(apiBackendFromSearch("?backend=rust")).toBeNull();
    expect(apiBackendFromSearch("?lang=rust")).toBeNull();
  });
});

describe("siteHostForBackend", () => {
  it("uses one site for both API twins", () => {
    expect(siteHostForBackend("go")).toBe(CANONICAL_SITE_HOST);
    expect(siteHostForBackend("python")).toBe(CANONICAL_SITE_HOST);
  });
});

describe("normalizeAudienceId", () => {
  it.each([
    [undefined, ""],
    [null, ""],
    ["", ""],
    ["   ", ""],
    ["  Acme-Corp  ", "acme-corp"],
    ["a1-b2", "a1-b2"],
    ["1abc", ""],
    ["-abc", ""],
    ["has space", ""],
    ["under_score", ""],
    ["a".repeat(64), "a".repeat(64)],
    ["a".repeat(65), ""],
  ])("normalizes %j to %j", (input, expected) => {
    expect(normalizeAudienceId(input)).toBe(expected);
  });
});

describe("getProfile", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("keeps optional project cards from the profile", async () => {
    const projects = [
      {
        id: "whoisben.dev",
        name: "whoisben.dev",
        url: "https://whoisben.dev",
        summary: "Portfolio site.",
      },
    ];
    fetchMock.mockResolvedValue(jsonResponse(fixtureProfile({ projects })));
    const profile = await getProfile();
    expect(profile.projects).toEqual(projects);
  });

  it("fetches the default profile", async () => {
    const body = fixtureProfile();
    fetchMock.mockResolvedValue(jsonResponse(body));

    await expect(getProfile()).resolves.toEqual(body as unknown as Profile);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/api/profile`);
    expect(init.cache).toBe("no-store");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("includes a normalized audience id in the query", async () => {
    fetchMock.mockResolvedValue(jsonResponse(fixtureProfile()));
    await getProfile("  Fixture-Co ");
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/api/profile?for=fixture-co`);
  });

  it("omits the query for an invalid audience id", async () => {
    fetchMock.mockResolvedValue(jsonResponse(fixtureProfile()));
    await getProfile("bad id!");
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/api/profile`);
  });

  it("accepts a valid audience block", async () => {
    const body = fixtureProfile({
      audience: { id: "fixture-co", label: "Fixture Co", company: "Fixture Company" },
    });
    fetchMock.mockResolvedValue(jsonResponse(body));
    await expect(getProfile("fixture-co")).resolves.toMatchObject({
      audience: { id: "fixture-co" },
    });
  });

  it("strips a null audience field from twin APIs", async () => {
    fetchMock.mockResolvedValue(jsonResponse(fixtureProfile({ audience: null })));
    await expect(getProfile()).resolves.not.toHaveProperty("audience");
  });

  it("shows visitors plain copy when the API is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(getProfile()).rejects.toThrow(
      "The profile could not be loaded right now. Please try again shortly.",
    );
  });

  it("shows visitors plain copy for non-OK responses", async () => {
    fetchMock.mockResolvedValue(new Response("nope", { status: 503 }));
    await expect(getProfile()).rejects.toThrow(
      "The profile could not be loaded right now. Please try again shortly.",
    );
  });

  it("keeps the API URL and start hint in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(getProfile()).rejects.toThrow(
      `The TalkToBen API at ${BASE} did not respond. Start it with: go run ./cmd/server`,
    );
  });

  it("names the Python start command when the Python API is unreachable in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(getProfile(undefined, "python.talktoben.ai")).rejects.toThrow(
      "The TalkToBen API at https://api.python.talktoben.ai did not respond. Start it with: uv run uvicorn app.main:app --reload --port 8081",
    );
  });

  it("keeps the HTTP status in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    fetchMock.mockResolvedValue(new Response("nope", { status: 503 }));
    await expect(getProfile()).rejects.toThrow(`The TalkToBen API at ${BASE} returned HTTP 503.`);
  });

  const invalidBodies: [string, unknown][] = [
    ["null", null],
    ["a string", "profile"],
    ["name type", fixtureProfile({ name: 1 })],
    ["displayName type", fixtureProfile({ displayName: 1 })],
    ["headline type", fixtureProfile({ headline: 1 })],
    ["location type", fixtureProfile({ location: 1 })],
    ["summary type", fixtureProfile({ summary: 1 })],
    ["photoUrl type", fixtureProfile({ photoUrl: 1 })],
    ["photoUrl blank", fixtureProfile({ photoUrl: "   " })],
    ["disclosure type", fixtureProfile({ disclosure: 1 })],
    ["placeholder type", fixtureProfile({ placeholder: "no" })],
    ["focusAreas not array", fixtureProfile({ focusAreas: "x" })],
    ["focusAreas bad entry", fixtureProfile({ focusAreas: [{ title: "t" }] })],
    ["focusAreas non-object entry", fixtureProfile({ focusAreas: [null] })],
    ["focusAreas bad title", fixtureProfile({ focusAreas: [{ title: 1, detail: "d" }] })],
    ["skills not array", fixtureProfile({ skills: "x" })],
    ["skills bad entry", fixtureProfile({ skills: [1] })],
    ["starters not array", fixtureProfile({ starters: "x" })],
    ["starters non-string", fixtureProfile({ starters: [1] })],
    ["starters blank", fixtureProfile({ starters: [" "] })],
    ["openingMessage type", fixtureProfile({ openingMessage: 1 })],
    ["openingMessage blank", fixtureProfile({ openingMessage: "  " })],
    ["links missing", fixtureProfile({ links: undefined })],
    ["links null", fixtureProfile({ links: null })],
    ["links email type", fixtureProfile({ links: { ...links(), email: 1 } })],
    ["links linkedin type", fixtureProfile({ links: { ...links(), linkedin: 1 } })],
    ["links github type", fixtureProfile({ links: { ...links(), github: 1 } })],
    ["links phone type", fixtureProfile({ links: { ...links(), phone: 1 } })],
    ["links website type", fixtureProfile({ links: { ...links(), website: 1 } })],
    ["projects not array", fixtureProfile({ projects: "x" })],
    ["projects null", fixtureProfile({ projects: null })],
    ["projects bad entry", fixtureProfile({ projects: [null] })],
    ["projects id type", fixtureProfile({ projects: [project({ id: 1 })] })],
    ["projects id blank", fixtureProfile({ projects: [project({ id: " " })] })],
    ["projects name type", fixtureProfile({ projects: [project({ name: 1 })] })],
    ["projects name blank", fixtureProfile({ projects: [project({ name: " " })] })],
    ["projects url type", fixtureProfile({ projects: [project({ url: 1 })] })],
    ["projects url blank", fixtureProfile({ projects: [project({ url: " " })] })],
    ["projects summary type", fixtureProfile({ projects: [project({ summary: 1 })] })],
    ["projects summary blank", fixtureProfile({ projects: [project({ summary: " " })] })],
    ["audience not object", fixtureProfile({ audience: "x" })],
    ["audience id type", fixtureProfile({ audience: { id: 1, label: "l", company: "c" } })],
    ["audience label type", fixtureProfile({ audience: { id: "i", label: 1, company: "c" } })],
    ["audience company type", fixtureProfile({ audience: { id: "i", label: "l", company: 1 } })],
  ];

  it.each(invalidBodies)("rejects a profile with invalid %s", async (_name, body) => {
    fetchMock.mockResolvedValue(jsonResponse(body));
    await expect(getProfile()).rejects.toThrow("returned a profile the site does not understand");
  });
});

describe("parseChatSearchParams", () => {
  it("normalizes single string values", () => {
    expect(parseChatSearchParams({ for: "  Acme-Corp ", backend: "python" })).toEqual({
      audienceId: "acme-corp",
      search: "?backend=python",
    });
    expect(parseChatSearchParams({ lang: "python" })).toEqual({
      audienceId: "",
      search: "?backend=python",
    });
  });

  it("picks the first value when a query parameter repeats", () => {
    expect(parseChatSearchParams({ for: ["acme", "other"], backend: ["go", "python"] })).toEqual({
      audienceId: "acme",
      search: "?backend=go",
    });
    expect(parseChatSearchParams({ lang: ["python", "go"] })).toEqual({
      audienceId: "",
      search: "?backend=python",
    });
  });

  it("returns empty values when parameters are missing or invalid", () => {
    expect(parseChatSearchParams({})).toEqual({ audienceId: "", search: "" });
    expect(parseChatSearchParams({ for: "123bad", lang: "" })).toEqual({
      audienceId: "",
      search: "",
    });
  });

  it("percent-encodes lang values", () => {
    expect(parseChatSearchParams({ backend: "go&foo=1" })).toEqual({
      audienceId: "",
      search: "?backend=go%26foo%3D1",
    });
  });
});

describe("loadChatProfile", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns ok with the loaded profile", async () => {
    const body = fixtureProfile();
    fetchMock.mockResolvedValue(jsonResponse(body));
    const result = await loadChatProfile("acme", "talktoben.ai", "?lang=go");
    expect(result).toEqual({ ok: true, profile: body });
    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE}/api/profile?for=acme`,
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("omits ?for= when audienceId is empty", async () => {
    const body = fixtureProfile();
    fetchMock.mockResolvedValue(jsonResponse(body));
    const result = await loadChatProfile("");
    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE}/api/profile`,
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("returns ok: false with the error message on failure", async () => {
    fetchMock.mockRejectedValue(new Error("boom"));
    const result = await loadChatProfile("");
    expect(result).toEqual({
      ok: false,
      message: "The profile could not be loaded right now. Please try again shortly.",
    });
  });

  it("uses a fallback message when a non-Error is thrown", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.reject("not an Error"),
    } as unknown as Response);
    const result = await loadChatProfile("");
    expect(result).toEqual({ ok: false, message: "The profile could not be loaded." });
  });
});

function links(): Record<string, unknown> {
  return fixtureProfile().links as Record<string, unknown>;
}
