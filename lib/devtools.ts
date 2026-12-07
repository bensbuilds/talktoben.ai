// Secret developer panel: frontend/backend switch, audience query, and direct API probes.

import {
  apiBaseUrl,
  normalizeAudienceId,
  pythonApiBaseUrl,
  resolveApiBackend,
  resolveRequestHost,
  type ApiBackend,
} from "@/lib/profile";

/** sessionStorage flag that keeps the developer panel open for this tab. */
export const DEVTOOLS_OPEN_KEY = "talktoben-devtools";

/** Query flag that opens the panel once, then is removed from the URL. */
export const DEVTOOLS_QUERY_PARAM = "devtools";

/** Which TalkToBen UI this page is. */
export type UiFrontend = "next" | "angular";

/** Frontend shown in the panel. This page is the Next.js client. */
export const DEVTOOLS_UI_FRONTEND: UiFrontend = "next";

/** Short labels for the frontend switch. */
export const UI_FRONTEND_LABELS: Record<UiFrontend, string> = {
  next: "Next.js",
  angular: "Angular",
};

/** Supporting line under each frontend option. */
export const UI_FRONTEND_DETAILS: Record<UiFrontend, string> = {
  next: "React · TypeScript",
  angular: "TypeScript",
};

/** Combined label for the current UI (tests and mono line). */
export const DEVTOOLS_FRONTEND_LABEL = "Next.js · TypeScript";

/** Production origins for each UI twin. */
export const UI_FRONTEND_ORIGINS: Record<UiFrontend, string> = {
  next: "https://talktoben.ai",
  angular: "https://angular.talktoben.ai",
};

/** Local ports for each UI twin (`next dev` / `ng serve`). */
export const UI_FRONTEND_LOCAL_PORTS: Record<UiFrontend, string> = {
  next: "3000",
  angular: "4200",
};

/** Keyboard event fields used to detect the developer-panel shortcut. */
export type DevtoolsShortcutEvent = {
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  repeat: boolean;
};

/** Which API call the developer panel will send. */
export type DevtoolsProbeId = "health" | "profile" | "chat" | "ask-ben";

/** One API call listed in the developer panel. */
export type DevtoolsProbeSpec = {
  id: DevtoolsProbeId;
  label: string;
  detail: string;
};

/** Request the panel sends for a probe. `null` from the builder means it is not runnable. */
export type DevtoolsProbeRequest = {
  id: DevtoolsProbeId;
  method: "GET" | "POST";
  url: string;
  headers: Record<string, string>;
  body?: string;
};

/** Outcome of one developer-panel API call, safe to render. */
export type DevtoolsProbeResult = {
  ok: boolean;
  status: number;
  elapsedMs: number;
  method: string;
  url: string;
  contentType: string;
  body: string;
  truncated: boolean;
};

/** Runtime facts the panel shows for the current page. */
export type DevtoolsSnapshot = {
  host: string;
  apiBackend: ApiBackend;
  apiBase: string;
  apiBaseReady: boolean;
  audienceId: string;
  pythonConfigured: boolean;
  /** Origin a Python switch will call. Empty when Python is not available. */
  pythonApiBase: string;
  /** Which UI this build is. */
  uiFrontend: UiFrontend;
  /** Display label for the current UI. */
  frontendLabel: string;
  /** Origin the other UI opens on from this page. */
  twinFrontendOrigin: string;
};

/** Inputs for building a probe. Blank chat or Ask Ben fields make that probe not runnable. */
export type DevtoolsProbeInput = {
  id: DevtoolsProbeId;
  apiBase: string;
  audienceId: string;
  chatMessage: string;
  askQuestion: string;
  askReply: string;
};

/** Options for `runDevtoolsProbe`. */
export type DevtoolsProbeOptions = {
  signal?: AbortSignal;
  now?: () => number;
  maxChars?: number;
};

/** API calls the panel can try against the backend this page is using. */
export const DEVTOOLS_PROBES: readonly DevtoolsProbeSpec[] = [
  {
    id: "health",
    label: "GET /health",
    detail: "Liveness of the API this page is calling.",
  },
  {
    id: "profile",
    label: "GET /api/profile",
    detail: "Public profile, including the audience overlay when one is set.",
  },
  {
    id: "chat",
    label: "POST /api/chat",
    detail: "Streams one real reply. This calls the model.",
  },
  {
    id: "ask-ben",
    label: "POST /api/ask-ben",
    detail: "Emails the question and reply to Ben.",
  },
];

const DEFAULT_PROBE_CHARS = 12_000;

/**
 * True for Ctrl+Alt+D (Mac: Control+Option+D) with no Shift, Meta, or key repeat.
 * Ctrl+Shift+D is the browser "bookmark all tabs" shortcut, so this chord stays out of its way.
 * Command+Option+D does not match — browsers report Meta, not Ctrl.
 */
export function isDevtoolsShortcut(event: DevtoolsShortcutEvent): boolean {
  return (
    event.code === "KeyD" &&
    event.ctrlKey &&
    event.altKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.repeat
  );
}

/** True when `?devtools=1` is present. Other values stay closed. */
export function devtoolsQueryOpens(search: string): boolean {
  return searchParamsFrom(search).get(DEVTOOLS_QUERY_PARAM) === "1";
}

/** True when this tab has the panel open. Storage failures count as closed. */
export function readDevtoolsOpen(storage: Pick<Storage, "getItem"> | null): boolean {
  try {
    return storage?.getItem(DEVTOOLS_OPEN_KEY) === "open";
  } catch {
    return false;
  }
}

/**
 * Remember or forget that the panel is open.
 * Private mode and some iframes throw on sessionStorage; the panel still works for the visit.
 */
export function writeDevtoolsOpen(
  storage: Pick<Storage, "setItem" | "removeItem"> | null,
  open: boolean,
): void {
  if (!storage) {
    return;
  }
  try {
    if (open) {
      storage.setItem(DEVTOOLS_OPEN_KEY, "open");
      return;
    }
    storage.removeItem(DEVTOOLS_OPEN_KEY);
  } catch {
    // Private mode and some iframes block sessionStorage. The panel stays closed.
  }
}

/**
 * Copy `href` (absolute) and set or delete query keys.
 * A `null` or empty value deletes the key. The result is a path with search and hash,
 * so assigning it stays on the current host.
 */
export function hrefWithUpdates(href: string, updates: Record<string, string | null>): string {
  // Accept absolute or path-only hrefs (Under the Hood chains these helpers).
  const url = new URL(href, "https://talktoben.ai");
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === "") {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, value);
    }
  }
  const query = url.searchParams.toString();
  return `${url.pathname}${query ? `?${query}` : ""}${url.hash}`;
}

/**
 * Load `url` with a full navigation so the server-rendered profile matches the query.
 * `assign` is `window.location.assign` in the browser; tests pass their own.
 */
export function assignLocation(url: string, assign: (next: string) => void): void {
  assign(url);
}

/**
 * Path that selects `backend`.
 * Go is the default, so that choice drops the parameter.
 */
export function hrefForBackend(href: string, backend: ApiBackend): string {
  return hrefWithUpdates(href, { backend: backend === "go" ? null : backend });
}

/**
 * Copy `href`, replace the hash, then apply query updates.
 * Used by Under the Hood so stack switches keep `?for=` and other live params.
 */
export function hrefWithHashAndUpdates(
  href: string,
  hash: string,
  updates: Record<string, string | null> = {},
): string {
  const url = new URL(href, "https://talktoben.ai");
  url.hash = hash.replace(/^#/, "");
  return hrefWithUpdates(url.href, updates);
}

/**
 * Angular twin URL that keeps the current page's query string (backend, audience, …).
 * Unlike `hrefForFrontend`, this does not force `?devtools=1`.
 */
export function hrefForAngularTwin(pageHref: string): string {
  const current = new URL(pageHref, "https://talktoben.ai");
  const next = new URL(
    `${current.pathname}${current.search}`,
    originForUiFrontend("angular", pageHref),
  );
  next.hash = "";
  return next.toString();
}

/**
 * Absolute URL for the chosen UI twin, keeping path, query, and hash.
 * Adds `?devtools=1` so the panel opens after a cross-origin jump
 * (sessionStorage does not follow the visitor to the other host).
 */
export function hrefForFrontend(href: string, frontend: UiFrontend): string {
  const current = new URL(href);
  const target = new URL(
    `${current.pathname}${current.search}${current.hash}`,
    originForUiFrontend(frontend, href),
  );
  target.searchParams.set(DEVTOOLS_QUERY_PARAM, "1");
  target.searchParams.delete("lang");
  return target.href;
}

/**
 * Origin for a UI twin from the current page.
 * Localhost keeps the same hostname and swaps the known dev ports.
 */
export function originForUiFrontend(frontend: UiFrontend, currentHref: string): string {
  let current: URL;
  try {
    current = new URL(currentHref);
  } catch {
    return UI_FRONTEND_ORIGINS[frontend];
  }
  const host = current.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") {
    return `${current.protocol}//${host}:${UI_FRONTEND_LOCAL_PORTS[frontend]}`;
  }
  return UI_FRONTEND_ORIGINS[frontend];
}

/**
 * Path that sets `?for=` to a normalized audience id.
 * Returns null when the text is not a valid slug. Blank text clears `for`.
 */
export function hrefForAudience(href: string, audienceId: string): string | null {
  const trimmed = audienceId.trim();
  if (!trimmed) {
    return hrefWithUpdates(href, { for: null });
  }
  const normalized = normalizeAudienceId(trimmed);
  if (!normalized) {
    return null;
  }
  return hrefWithUpdates(href, { for: normalized });
}

/**
 * Host, API base, backend, and audience for the open panel.
 * Pass `pageHref` (the full page URL) so the twin UI origin keeps the local protocol and host.
 */
export function devtoolsSnapshot(
  host: string | null,
  search: string,
  pageHref?: string,
): DevtoolsSnapshot {
  const resolvedHost = resolveRequestHost(host);
  const href = pageHrefForTwinOrigin(pageHref, resolvedHost);
  return {
    host: resolvedHost,
    apiBackend: resolveApiBackend(host, search),
    ...readApiBase(host, search),
    audienceId: normalizeAudienceId(searchParamsFrom(search).get("for")),
    pythonConfigured: pythonApiConfigured(),
    pythonApiBase: pythonApiBaseUrl(),
    uiFrontend: DEVTOOLS_UI_FRONTEND,
    frontendLabel: DEVTOOLS_FRONTEND_LABEL,
    // This package is the Next.js UI; the twin is always Angular.
    twinFrontendOrigin: originForUiFrontend("angular", href),
  };
}

/**
 * Absolute page URL used to pick the twin UI origin.
 * Blank `pageHref` falls back to the resolved host (or localhost).
 */
export function pageHrefForTwinOrigin(pageHref: string | undefined, resolvedHost: string): string {
  const trimmed = pageHref?.trim() ?? "";
  if (trimmed) {
    return trimmed;
  }
  return `http://${resolvedHost || "localhost"}/`;
}

/** Map a `<select>` value back to a probe id, or null when it is not one of ours. */
export function devtoolsProbeId(value: string): DevtoolsProbeId | null {
  const match = DEVTOOLS_PROBES.find((probe) => probe.id === value);
  return match ? match.id : null;
}

/**
 * Build the fetch for a probe.
 * Returns null when the API base is not an http(s) URL, or when chat / Ask Ben text is blank.
 */
export function devtoolsProbeRequest(input: DevtoolsProbeInput): DevtoolsProbeRequest | null {
  const base = input.apiBase.trim().replace(/\/$/, "");
  if (!/^https?:\/\//i.test(base)) {
    return null;
  }
  switch (input.id) {
    case "health":
      return {
        id: "health",
        method: "GET",
        url: `${base}/health`,
        headers: { Accept: "application/json" },
      };
    case "profile":
      return profileProbe(base, input.audienceId);
    case "chat":
      return chatProbe(base, input);
    case "ask-ben":
      return askBenProbe(base, input);
  }
}

/**
 * Send a probe and capture status, timing, and a capped body.
 * Abort errors are rethrown so the caller can ignore a cancelled run.
 */
export async function runDevtoolsProbe(
  request: DevtoolsProbeRequest,
  fetchImpl: typeof fetch,
  options: DevtoolsProbeOptions = {},
): Promise<DevtoolsProbeResult> {
  const now = options.now ?? Date.now;
  const maxChars = options.maxChars ?? DEFAULT_PROBE_CHARS;
  const started = now();

  const finish = (
    partial: Pick<DevtoolsProbeResult, "ok" | "status" | "contentType" | "body" | "truncated">,
  ): DevtoolsProbeResult => ({
    ...partial,
    elapsedMs: now() - started,
    method: request.method,
    url: request.url,
  });

  let response: Response;
  try {
    response = await fetchImpl(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: options.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    return finish({
      ok: false,
      status: 0,
      contentType: "",
      body: thrownMessage(error, "The request failed."),
      truncated: false,
    });
  }

  const contentType = response.headers.get("content-type") ?? "";
  let raw = "";
  try {
    raw = await response.text();
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    return finish({
      ok: false,
      status: response.status,
      contentType,
      body: thrownMessage(error, "The response could not be read."),
      truncated: false,
    });
  }

  if (raw.length > maxChars) {
    return finish({
      ok: response.ok,
      status: response.status,
      contentType,
      body: `${raw.slice(0, maxChars)}\n… truncated`,
      truncated: true,
    });
  }
  return finish({
    ok: response.ok,
    status: response.status,
    contentType,
    body: formatProbeBody(raw),
    truncated: false,
  });
}

/**
 * curl.exe command for a probe, quoted for PowerShell.
 * `-d` is single-quoted so JSON double quotes survive. Apostrophes in the body are doubled.
 */
export function curlForProbe(request: DevtoolsProbeRequest): string {
  const parts = ["curl.exe", "-sS"];
  if (request.method !== "GET") {
    parts.push("-X", request.method);
  }
  parts.push(powershellDoubleQuote(request.url));
  for (const [name, value] of Object.entries(request.headers)) {
    parts.push("-H", powershellDoubleQuote(`${name}: ${value}`));
  }
  if (request.body !== undefined) {
    parts.push("-d", powershellSingleQuote(request.body));
  }
  return parts.join(" ");
}

/** True when `error` is a fetch abort. DOMException is an Error in browsers and Node. */
export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function searchParamsFrom(search: string): URLSearchParams {
  const query = search.startsWith("?") ? search.slice(1) : search;
  return new URLSearchParams(query);
}

function pythonApiConfigured(): boolean {
  return pythonApiBaseUrl() !== "";
}

function readApiBase(
  host: string | null,
  search: string,
): Pick<DevtoolsSnapshot, "apiBase" | "apiBaseReady"> {
  try {
    return { apiBase: apiBaseUrl(host, search), apiBaseReady: true };
  } catch (error) {
    return {
      apiBase: thrownMessage(error, "The API base URL is not configured."),
      apiBaseReady: false,
    };
  }
}

function profileProbe(base: string, audienceId: string): DevtoolsProbeRequest {
  const audience = audienceId.trim();
  const url = audience
    ? `${base}/api/profile?for=${encodeURIComponent(audience)}`
    : `${base}/api/profile`;
  return {
    id: "profile",
    method: "GET",
    url,
    headers: { Accept: "application/json" },
  };
}

function chatProbe(base: string, input: DevtoolsProbeInput): DevtoolsProbeRequest | null {
  const content = input.chatMessage.trim();
  if (!content) {
    return null;
  }
  const payload: { messages: { role: "user"; content: string }[]; audience?: string } = {
    messages: [{ role: "user", content }],
  };
  const audience = input.audienceId.trim();
  if (audience) {
    payload.audience = audience;
  }
  return {
    id: "chat",
    method: "POST",
    url: `${base}/api/chat`,
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  };
}

function askBenProbe(base: string, input: DevtoolsProbeInput): DevtoolsProbeRequest | null {
  const question = input.askQuestion.trim();
  const reply = input.askReply.trim();
  if (!question || !reply) {
    return null;
  }
  return {
    id: "ask-ben",
    method: "POST",
    url: `${base}/api/ask-ben`,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question, reply }),
  };
}

function formatProbeBody(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "(empty body)";
  }
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2);
  } catch {
    return raw;
  }
}

function thrownMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

function powershellDoubleQuote(value: string): string {
  return `"${value.replaceAll('"', '\\"')}"`;
}

function powershellSingleQuote(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}
