import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ChatRequestError,
  type ChatMessage,
  publicChatError,
  streamChat,
  submitAskBen,
} from "@/lib/chat";

const BASE = "https://api.example.test";
const messages: ChatMessage[] = [{ role: "user", content: "Fixture question?" }];

/** Build an SSE response whose body is delivered in the given chunks. */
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

function token(text: string): string {
  return `event: token\ndata: ${JSON.stringify({ text })}\n\n`;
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

describe("publicChatError", () => {
  it("maps 429 to a rate limit message", () => {
    expect(publicChatError(429)).toMatch(/Too many requests/);
  });

  it("maps 5xx to a server message", () => {
    expect(publicChatError(500)).toMatch(/our side/);
    expect(publicChatError(503)).toMatch(/our side/);
  });

  it("maps other and missing statuses to a generic message", () => {
    expect(publicChatError(400)).toMatch(/unexpected error/);
    expect(publicChatError()).toMatch(/unexpected error/);
  });

  it("keeps the first-failure copy on the first miss", () => {
    expect(publicChatError(429, 1)).toBe(
      "Too many requests right now. Please wait a moment and retry.",
    );
    expect(publicChatError(500, 1)).toBe("Something went wrong on our side. Please retry.");
    expect(publicChatError(400, 1)).toBe("An unexpected error occurred. Please retry.");
  });

  it("switches copy after the same question fails again", () => {
    expect(publicChatError(429, 2)).toBe("Still too many requests. Wait a minute, then retry.");
    expect(publicChatError(429, 4)).toBe("Still too many requests. Wait a minute, then retry.");
    expect(publicChatError(500, 2)).toBe(
      "We're still having trouble on our side. Retry in a minute, or ask something else.",
    );
    expect(publicChatError(503, 3)).toBe(
      "We're still having trouble on our side. Retry in a minute, or ask something else.",
    );
    expect(publicChatError(400, 2)).toBe(
      "This question still isn't going through. Retry, ask something else, or refresh the page.",
    );
    expect(publicChatError(undefined, 2)).toBe(
      "This question still isn't going through. Retry, ask something else, or refresh the page.",
    );
  });
});

describe("ChatRequestError", () => {
  it("carries message, name and status", () => {
    const error = new ChatRequestError("boom", 418);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ChatRequestError");
    expect(error.message).toBe("boom");
    expect(error.status).toBe(418);
  });

  it("allows an undefined status", () => {
    expect(new ChatRequestError("boom").status).toBeUndefined();
  });
});

describe("streamChat", () => {
  it("streams tokens, then calls onDone", async () => {
    fetchMock.mockResolvedValue(
      sseResponse([token("Hel"), token("lo"), "event: done\ndata: {}\n\n"]),
    );
    const onToken = vi.fn();
    const onDone = vi.fn();
    const controller = new AbortController();

    await streamChat(messages, { onToken, onDone, signal: controller.signal });

    expect(onToken.mock.calls).toEqual([["Hel"], ["lo"]]);
    expect(onDone).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/api/chat`);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    });
    expect(init.signal).toBe(controller.signal);
    expect(JSON.parse(init.body)).toEqual({ messages });
  });

  it("sends a trimmed audience id", async () => {
    fetchMock.mockResolvedValue(sseResponse(["event: done\ndata: {}\n\n"]));
    await streamChat(messages, { onToken: vi.fn(), onDone: vi.fn() }, "  fixture-co ");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      messages,
      audience: "fixture-co",
    });
  });

  it("omits a blank audience id", async () => {
    fetchMock.mockResolvedValue(sseResponse(["event: done\ndata: {}\n\n"]));
    await streamChat(messages, { onToken: vi.fn(), onDone: vi.fn() }, "   ");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ messages });
  });

  it("reassembles events split across chunks", async () => {
    const full = `${token("split")}event: done\ndata: {}\n\n`;
    fetchMock.mockResolvedValue(
      sseResponse([full.slice(0, 10), full.slice(10, 25), full.slice(25)]),
    );
    const onToken = vi.fn();
    const onDone = vi.fn();
    await streamChat(messages, { onToken, onDone });
    expect(onToken).toHaveBeenCalledWith("split");
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("ignores comments, unknown events, and empty/invalid token payloads", async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        ": keep-alive\n\n",
        "event: ping\ndata: {}\n\n",
        "data: {}\n\n",
        'event: token\ndata: {"text":""}\n\n',
        "event: token\ndata: not-json\n\n",
        "event: token\ndata: 42\n\n",
        "event: token\ndata: null\n\n",
        'event: token\ndata: {"other":"x"}\n\n',
        'event: token\ndata: {"text":5}\n\n',
        'event: token\nid: 1\ndata: {"text":"ok"}\n\n',
        "event: done\ndata: {}\n\n",
      ]),
    );
    const onToken = vi.fn();
    const onDone = vi.fn();
    await streamChat(messages, { onToken, onDone });
    expect(onToken.mock.calls).toEqual([["ok"]]);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("joins multi-line data fields", async () => {
    fetchMock.mockResolvedValue(
      sseResponse(['event: token\ndata: {"text":\ndata: "multi"}\n\n', "event: done\ndata:\n\n"]),
    );
    const onToken = vi.fn();
    await streamChat(messages, { onToken, onDone: vi.fn() });
    expect(onToken).toHaveBeenCalledWith("multi");
  });

  it("stops processing events after done", async () => {
    fetchMock.mockResolvedValue(sseResponse([`event: done\ndata: {}\n\n${token("late")}`]));
    const onToken = vi.fn();
    const onDone = vi.fn();
    await streamChat(messages, { onToken, onDone });
    expect(onToken).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("throws a generic error on an SSE error event", async () => {
    fetchMock.mockResolvedValue(
      sseResponse(['event: error\ndata: {"error":"raw internal detail"}\n\n']),
    );
    const error = await streamChat(messages, { onToken: vi.fn(), onDone: vi.fn() }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ChatRequestError);
    expect((error as ChatRequestError).message).toBe(publicChatError());
    expect((error as ChatRequestError).message).not.toContain("raw internal detail");
  });

  it("throws when the stream ends without done", async () => {
    fetchMock.mockResolvedValue(sseResponse([token("partial")]));
    const onDone = vi.fn();
    await expect(streamChat(messages, { onToken: vi.fn(), onDone })).rejects.toThrow(
      publicChatError(),
    );
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    [429, publicChatError(429)],
    [500, publicChatError(500)],
    [400, publicChatError(400)],
  ])("maps HTTP %i to a public error", async (status, message) => {
    fetchMock.mockResolvedValue(new Response("internal detail", { status }));
    const error = await streamChat(messages, { onToken: vi.fn(), onDone: vi.fn() }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ChatRequestError);
    expect((error as ChatRequestError).message).toBe(message);
    expect((error as ChatRequestError).status).toBe(status);
  });

  it("throws when an OK response has no body", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    // 204 is not `ok`-failing for Response.ok (2xx) but has a null body.
    const error = await streamChat(messages, { onToken: vi.fn(), onDone: vi.fn() }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ChatRequestError);
    expect((error as ChatRequestError).message).toBe(publicChatError());
    expect((error as ChatRequestError).status).toBe(204);
  });
});

describe("submitAskBen", () => {
  const input = { question: "Fixture question?", reply: "Fixture reply." };

  it("posts the question and reply and returns the API result", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "abc", message: "Sent." }));
    await expect(submitAskBen(input)).resolves.toEqual({ id: "abc", message: "Sent." });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/api/ask-ben`);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      Accept: "application/json",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(init.body)).toEqual(input);
  });

  it.each([
    ["null", null],
    ["a string", "ok"],
    ["no id", { message: "m" }],
    ["non-string id", { id: 1, message: "m" }],
    ["no message", { id: "i" }],
    ["non-string message", { id: "i", message: 1 }],
  ])("falls back to a default result for %s", async (_name, body) => {
    fetchMock.mockResolvedValue(Response.json(body));
    await expect(submitAskBen(input)).resolves.toEqual({
      id: "",
      message: "Thanks — this was sent to Ben to review.",
    });
  });

  it("surfaces the API error message", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "Rate limited." }, { status: 429 }));
    const error = await submitAskBen(input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ChatRequestError);
    expect((error as ChatRequestError).message).toBe("Rate limited.");
    expect((error as ChatRequestError).status).toBe(429);
  });

  it.each([
    ["null", Response.json(null, { status: 400 })],
    ["a non-string error", Response.json({ error: 5 }, { status: 400 })],
    ["an object without error", Response.json({}, { status: 400 })],
    ["a non-JSON body", new Response("<html>", { status: 400 })],
  ])("falls back to the HTTP status for %s", async (_name, response) => {
    fetchMock.mockResolvedValue(response);
    await expect(submitAskBen(input)).rejects.toThrow("Chat failed with HTTP 400.");
  });
});
