import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RoleOverlayError,
  completeRoleOverlaySteps,
  createRoleOverlay,
  noteRoleOverlayProgress,
  publicRoleOverlayError,
  roleOverlayErrorMessage,
  roleOverlayPath,
} from "@/lib/role-overlay";

const BASE = "https://api.example.test";

function sseResponse(chunks: string[], init?: ResponseInit): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
    ...init,
  });
}

function progress(step: string, label: string): string {
  return `event: progress\ndata: ${JSON.stringify({ step, label })}\n\n`;
}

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

describe("role overlay helpers", () => {
  it("builds the chat path and step list", () => {
    expect(roleOverlayPath("role-abc")).toBe("/?for=role-abc");
    expect(roleOverlayPath("role a")).toBe("/?for=role%20a");
    const active = noteRoleOverlayProgress([], { step: "check", label: "Checking the link" });
    const next = noteRoleOverlayProgress(active, { step: "fetch", label: "Fetching the posting" });
    expect(next.map((step) => step.status)).toEqual(["done", "active"]);
    expect(completeRoleOverlaySteps(next).every((step) => step.status === "done")).toBe(true);
  });

  it("maps failures the page can show", () => {
    expect(publicRoleOverlayError(400)).toMatch(/https link/);
    expect(publicRoleOverlayError(429)).toMatch(/Wait an hour/);
    expect(publicRoleOverlayError(413)).toMatch(/too long/);
    expect(publicRoleOverlayError(500)).toMatch(/could not be created/);
    expect(publicRoleOverlayError()).toMatch(/could not be created/);
    expect(roleOverlayErrorMessage(new RoleOverlayError("url must be an https link"))).toMatch(
      /https link/,
    );
    expect(roleOverlayErrorMessage("nope")).toMatch(/could not be created/);
  });
});

describe("createRoleOverlay", () => {
  it("reports progress and returns the overlay", async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        progress("check", "Checking the link"),
        ": keep-alive\n\n",
        `event: progress\ndata: ${JSON.stringify({ step: 1 })}\n\n`,
        progress("write", "Writing the overlay"),
        `event: done\ndata: ${JSON.stringify({
          id: "role-1",
          label: "Example — Role",
          company: "Example",
        })}\n\n`,
      ]),
    );
    const seen: string[] = [];
    const result = await createRoleOverlay("https://example.com/jobs/1", {
      onProgress: (step) => seen.push(step.step),
    });
    expect(seen).toEqual(["check", "write"]);
    expect(result).toEqual({ id: "role-1", label: "Example — Role", company: "Example" });
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/api/role-overlays`);
  });

  it("uses a safe error from the stream and hides anything else", async () => {
    fetchMock.mockResolvedValueOnce(
      sseResponse([
        `event: error\ndata: ${JSON.stringify({ error: "url host is not public" })}\n\n`,
      ]),
    );
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/not public/);
    fetchMock.mockResolvedValueOnce(
      sseResponse([`event: error\ndata: ${JSON.stringify({ error: "secret stack" })}\n\n`]),
    );
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
    fetchMock.mockResolvedValueOnce(sseResponse(["event: error\ndata: not-json\n\n"]));
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
    fetchMock.mockResolvedValueOnce(sseResponse(["event: error\ndata: null\n\n"]));
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
    fetchMock.mockResolvedValueOnce(sseResponse(["event: error\ndata: []\n\n"]));
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
  });

  it("fails when the stream ends without a usable overlay", async () => {
    fetchMock.mockResolvedValueOnce(sseResponse(["event: ping\ndata: {}\n\n"]));
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
    fetchMock.mockResolvedValueOnce(
      sseResponse([`event: done\ndata: ${JSON.stringify({ id: 1 })}\n\n`]),
    );
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));
    await expect(
      createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
    ).rejects.toThrow(/could not be created/);
  });

  it("maps HTTP statuses", async () => {
    for (const status of [400, 413, 429, 500]) {
      fetchMock.mockResolvedValueOnce(new Response("no", { status }));
      await expect(
        createRoleOverlay("https://example.com/jobs/1", { onProgress: () => {} }),
      ).rejects.toBeInstanceOf(RoleOverlayError);
    }
  });
});
