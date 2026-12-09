// Browser client for streaming chat and Ask Ben.
import { apiBaseUrl } from "@/lib/profile";
import type { components } from "@/types/openapi";

/** One turn of the conversation sent to the chat API. */
export type ChatMessage = components["schemas"]["ChatMessage"];

/** Speaker of a chat message. */
export type ChatRole = ChatMessage["role"];

/** Callbacks and optional abort signal for `streamChat`. */
export type StreamHandlers = {
  onToken: (text: string) => void;
  onDone: () => void;
  signal?: AbortSignal;
};

/** Error with visitor-safe message; `status` is the HTTP status when known. */
export class ChatRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ChatRequestError";
  }
}

/** POST /api/chat and consume the SSE stream (`token` / `done` / `error`). */
export async function streamChat(
  messages: ChatMessage[],
  handlers: StreamHandlers,
  audienceId?: string,
): Promise<void> {
  const body: { messages: ChatMessage[]; audience?: string } = { messages };
  const audience = audienceId?.trim();
  if (audience) {
    body.audience = audience;
  }
  const response = await fetch(`${apiBaseUrl()}/api/chat`, {
    method: "POST",
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: handlers.signal,
  });

  if (!response.ok) {
    throw new ChatRequestError(publicChatError(response.status), response.status);
  }
  if (!response.body) {
    throw new ChatRequestError(publicChatError(), response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  while (!finished) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    // split() always yields at least one element, so pop() is never undefined.
    buffer = parts.pop() as string;
    for (const part of parts) {
      const event = parseSSE(part);
      if (!event) {
        continue;
      }
      if (event.event === "token") {
        const text = readTokenText(event.data);
        if (text) {
          handlers.onToken(text);
        }
        continue;
      }
      if (event.event === "error") {
        throw new ChatRequestError(publicChatError());
      }
      if (event.event === "done") {
        // This break leaves only the for loop; the while loop exits because finished is set.
        finished = true;
        handlers.onDone();
        break;
      }
    }
  }

  if (!finished) {
    throw new ChatRequestError(publicChatError());
  }
}

/**
 * Visitor-facing copy for a failed chat turn. Never includes raw API text.
 *
 * `failures` counts consecutive failures of the same question, including this
 * one. The first failure asks for a retry. Later failures say it is still
 * failing. A rate limit keeps asking the visitor to wait.
 */
export function publicChatError(status?: number, failures = 1): string {
  const repeated = failures >= 2;
  if (status === 429) {
    return repeated
      ? "Still too many requests. Wait a minute, then retry."
      : "Too many requests right now. Please wait a moment and retry.";
  }
  if (status !== undefined && status >= 500) {
    return repeated
      ? "We're still having trouble on our side. Retry in a minute, or ask something else."
      : "Something went wrong on our side. Please retry.";
  }
  return repeated
    ? "This question still isn't going through. Retry, ask something else, or refresh the page."
    : "An unexpected error occurred. Please retry.";
}

function parseSSE(block: string): { event: string; data: string } | null {
  let event = "message";
  const dataLines: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) {
      event = line.slice("event:".length).trim();
      continue;
    }
    if (line.startsWith("data:")) {
      dataLines.push(line.slice("data:".length).trimStart());
    }
  }
  if (dataLines.length === 0) {
    return null;
  }
  return { event, data: dataLines.join("\n") };
}

function readTokenText(data: string): string {
  try {
    const parsed: unknown = JSON.parse(data);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "text" in parsed &&
      typeof (parsed as { text: unknown }).text === "string"
    ) {
      return (parsed as { text: string }).text;
    }
  } catch {
    return "";
  }
  return "";
}

/** POST /api/ask-ben to forward an unanswered question and reply to Ben. */
export async function submitAskBen(input: {
  question: string;
  reply: string;
}): Promise<{ id: string; message: string }> {
  const response = await fetch(`${apiBaseUrl()}/api/ask-ben`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question: input.question,
      reply: input.reply,
    }),
  });

  if (!response.ok) {
    throw new ChatRequestError(await readErrorMessage(response), response.status);
  }

  const body: unknown = await response.json();
  if (
    typeof body === "object" &&
    body !== null &&
    "id" in body &&
    typeof (body as { id: unknown }).id === "string" &&
    "message" in body &&
    typeof (body as { message: unknown }).message === "string"
  ) {
    return {
      id: (body as { id: string }).id,
      message: (body as { message: string }).message,
    };
  }
  return { id: "", message: "Thanks — this was sent to Ben to review." };
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof (body as { error: unknown }).error === "string"
    ) {
      return (body as { error: string }).error;
    }
  } catch {
    // Fall through to the status text.
  }
  return `Chat failed with HTTP ${response.status}.`;
}
