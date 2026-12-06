// Public career profile returned by GET /api/profile.
// Types are derived from types/openapi.d.ts (generated from talktoben-openapi/openapi.yaml).
import type { components } from "@/types/openapi";

/** A themed area of focus with a short description. */
export type FocusArea = components["schemas"]["FocusArea"];

/** A public site the chat may render as a card when a reply contains its URL. */
export type ProfileProject = components["schemas"]["Project"];

/** Public contact/profile links; email and phone may be empty. */
export type ProfileLinks = components["schemas"]["ProfileLinks"];

/** Audience overlay metadata attached to a profile when `?for=` matches. */
export type AudienceMeta = components["schemas"]["AudienceMeta"];

/** Public career profile returned by GET /api/profile. */
export type Profile = components["schemas"]["Profile"];

/** Shown when the API cannot be reached. Keep this aligned with profile.json. */
export const disclosureFallback =
  "You are talking with an AI representation of Benjamin, not with Benjamin directly.";

/** Offline starter prompts shown when the API profile is unavailable. */
export const startersFallback = [
  "Tell me about your experience.",
  "What's your tech stack?",
  "What's next for your career?",
];

/** Extra prompts shown in the “Other questions” dropdown. */
export const moreStarters = [
  "What's an engineering accomplishment you're proud of?",
  "What's your experience with APIs and integrations?",
  "How do you approach reliability and cost in production systems?",
  "How are you using AI in your work?",
  "How do you approach system design?",
  "What's the most interesting problem you've solved?",
  "How do you collaborate with other engineers?",
  "What's something your résumé doesn't tell me?",
] as const;

/** Offline opening chat message used when the API profile is unavailable. */
export const openingMessageFallback = [
  "Hey there! You've reached Ben's digital counterpart. Same engineering background, fewer coffee breaks.",
  "I'm here to chat about his experience, technical skills, projects, and whatever else you're curious about. Pick a question above to get started, or go off-script.",
  "Prefer the original Ben? You'll find his contact info and résumé on this page.",
  "Make yourself at home!",
].join("\n\n");

/**
 * Compact greeting for `/embed` when no audience overlay is active.
 * Omits starter and About Me cues that only exist on the full-page chat.
 * An overlay still uses its own opening message, including the Worth asking buttons.
 */
export const embedOpeningMessage = [
  "Hey there! You've reached Ben's digital counterpart. Same engineering background, fewer coffee breaks.",
  "I'm here to chat about his experience, technical skills, projects, and whatever else you're curious about.",
  "Make yourself at home!",
].join("\n\n");

/** Offline profile with no private contact details. */
export const profileFallback: Profile = {
  name: "Benjamin",
  displayName: "Ben",
  headline: "Senior Software Engineer",
  location: "Columbus, Ohio",
  summary:
    "Over 10 years of engineering experience in bank data integrations, service modernization, scalability, and cost optimization. Contributed to scaling a consumer product from thousands to millions of customers.",
  photoUrl: "/images/portraits/portrait.jpg",
  disclosure: disclosureFallback,
  placeholder: true,
  focusAreas: [],
  skills: [],
  starters: startersFallback,
  openingMessage: openingMessageFallback,
  links: {
    // Contact details come from the API/S3 profile at runtime — keep offline
    // fallback free of private contact info in this public repo.
    email: "",
    linkedin: "https://www.linkedin.com/in/benjamin-gregg/",
    github: "https://github.com/bensbuilds",
    phone: "",
    website: "https://whoisben.dev",
  },
};

/** Fallback profile whose summary carries an error message (if provided). */
export function unavailableProfile(message: string): Profile {
  return { ...profileFallback, summary: message || profileFallback.summary };
}

/** Which language backend the current host is wired to. */
export type ApiBackend = "go" | "python";

/** Next.js site. Both API twins are selected here with `?backend=`. */
export const CANONICAL_SITE_HOST = "talktoben.ai";

/** Previous Python site host. Requests here redirect to the canonical host. */
export const LEGACY_PYTHON_SITE_HOST = "python.talktoben.ai";

/** Hostnames that should call the Python API when the query does not say otherwise. */
const PYTHON_SITE_HOSTS = new Set([LEGACY_PYTHON_SITE_HOST]);

/**
 * Parse `?backend=go|python`. `?lang=` is the older name and is used only when
 * `backend` is absent. Invalid or missing values are null.
 */
export function apiBackendFromSearch(search: string): ApiBackend | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const raw = params.has("backend") ? params.get("backend") : params.get("lang");
  return raw === "go" || raw === "python" ? raw : null;
}

/** Production UI hostname. Go and Python share this host. */
export function siteHostForBackend(_backend: ApiBackend): string {
  return CANONICAL_SITE_HOST;
}

/**
 * Normalize a Host header or browser hostname (strip port, lowercase).
 * Empty when neither a header nor `window` is available (e.g. build time).
 */
export function resolveRequestHost(hostHeader?: string | null): string {
  if (hostHeader && hostHeader.trim() !== "") {
    return hostHeader.split(":")[0].trim().toLowerCase();
  }
  if (typeof window !== "undefined") {
    return window.location.hostname.toLowerCase();
  }
  return "";
}

/**
 * Python origin used by `next dev` when `NEXT_PUBLIC_PYTHON_API_BASE_URL` is unset.
 * 8081 leaves 8080 free for the Go API.
 */
const DEV_PYTHON_API_BASE_URL = "http://localhost:8081";

/**
 * Python API origin.
 * Uses `NEXT_PUBLIC_PYTHON_API_BASE_URL` when it is set. `next dev` falls back to
 * `http://localhost:8081` so the developer panel can switch twins without a rebuild.
 * Empty outside development when the variable is unset.
 */
export function pythonApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_PYTHON_API_BASE_URL?.replace(/\/$/, "") ?? "";
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === "development") {
    return DEV_PYTHON_API_BASE_URL;
  }
  return "";
}

/**
 * Which API twin this host uses (`python` only when a Python origin is available).
 * Optional `search` lets `?backend=` (or the older `?lang=`) override the host.
 */
export function resolveApiBackend(host?: string | null, search?: string | null): ApiBackend {
  const fromLang = search != null && search !== "" ? apiBackendFromSearch(search) : null;
  const pythonReady = pythonApiBaseUrl() !== "";
  if (fromLang === "go") {
    return "go";
  }
  if (fromLang === "python" && pythonReady) {
    return "python";
  }
  const resolved = resolveRequestHost(host);
  if (PYTHON_SITE_HOSTS.has(resolved) && pythonReady) {
    return "python";
  }
  return "go";
}

/**
 * Resolve the API base URL.
 * On `?backend=python` (or the legacy `python.talktoben.ai` host), uses the Python
 * origin from `pythonApiBaseUrl`. Otherwise `NEXT_PUBLIC_API_BASE_URL` (dev defaults
 * to localhost:8080). In the browser, `window.location.search` supplies the query
 * when `search` is omitted.
 */
export function apiBaseUrl(host?: string | null, search?: string | null): string {
  const resolvedSearch = search ?? (typeof window !== "undefined" ? window.location.search : null);
  if (resolveApiBackend(host, resolvedSearch) === "python") {
    return pythonApiBaseUrl();
  }
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === "development") {
    return "http://localhost:8080";
  }
  throw new Error("NEXT_PUBLIC_API_BASE_URL is required");
}

/** Normalize an audience id to lowercase slug form, or "" when invalid. */
export function normalizeAudienceId(value: string | undefined | null): string {
  const id = (value ?? "").trim().toLowerCase();
  if (!id || id.length > 64) {
    return "";
  }
  if (!/^[a-z][a-z0-9-]*$/.test(id)) {
    return "";
  }
  return id;
}

/** Command that starts the Go API locally; shown in development error messages. */
const GO_START_COMMAND = "go run ./cmd/server";

/** Command that starts the Python API locally; shown in development error messages. */
const PYTHON_START_COMMAND = "uv run uvicorn app.main:app --reload --port 8081";

/**
 * Fetch the public profile (optionally for an audience).
 * Pass `host` on the server (from the request Host header). Pass `search` when
 * `?backend=` should override the host.
 */
export async function getProfile(
  audienceId?: string,
  host?: string | null,
  search?: string | null,
): Promise<Profile> {
  const base = apiBaseUrl(host, search);
  const startCommand =
    resolveApiBackend(host, search) === "python" ? PYTHON_START_COMMAND : GO_START_COMMAND;
  const forId = normalizeAudienceId(audienceId);
  const url = forId
    ? `${base}/api/profile?for=${encodeURIComponent(forId)}`
    : `${base}/api/profile`;
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    throw profileLoadError(
      `The TalkToBen API at ${base} did not respond. Start it with: ${startCommand}`,
    );
  }
  if (!response.ok) {
    throw profileLoadError(`The TalkToBen API at ${base} returned HTTP ${response.status}.`);
  }
  const body: unknown = await response.json();
  // Some twins serialize absent overlays as `null`; treat like omit (Go omitempty).
  if (isRecord(body) && body.audience === null) {
    delete body.audience;
  }
  if (!isProfile(body)) {
    throw new Error("The TalkToBen API returned a profile the site does not understand.");
  }
  return body;
}

/** Query parameters accepted by the full-page and embed chat routes. */
export type ChatSearchParams = {
  for?: string | string[];
  backend?: string | string[];
  /** Older name for `backend`. Used only when `backend` is absent. */
  lang?: string | string[];
};

/**
 * Normalize `?for=` and `?backend=` from Next.js `searchParams`.
 * When a query key appears more than once, the first value wins.
 * `?lang=` fills in when `backend` was not sent.
 */
export function parseChatSearchParams(params: ChatSearchParams): {
  audienceId: string;
  search: string;
} {
  const rawFor = Array.isArray(params.for) ? params.for[0] : params.for;
  const rawBackend = Array.isArray(params.backend) ? params.backend[0] : params.backend;
  const rawLang = Array.isArray(params.lang) ? params.lang[0] : params.lang;
  const raw = rawBackend || rawLang;
  return {
    audienceId: normalizeAudienceId(rawFor),
    search: raw ? `?backend=${encodeURIComponent(raw)}` : "",
  };
}

/** Result of loading a profile for a chat page without throwing to Next's error boundary. */
export type ProfileLoadResult = { ok: true; profile: Profile } | { ok: false; message: string };

/**
 * Load the public profile for a chat page, catching failures so the page can
 * still render with the offline fallback profile and an error notice.
 */
export async function loadChatProfile(
  audienceId: string,
  host?: string | null,
  search?: string | null,
): Promise<ProfileLoadResult> {
  try {
    return { ok: true, profile: await getProfile(audienceId || undefined, host, search) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The profile could not be loaded.";
    return { ok: false, message };
  }
}

/**
 * Error for a failed profile load. Visitors see plain copy, since the message is
 * rendered in the chat. Development keeps the detail (API URL, start command).
 */
function profileLoadError(detail: string): Error {
  return new Error(
    process.env.NODE_ENV === "development"
      ? detail
      : "The profile could not be loaded right now. Please try again shortly.",
  );
}

function isProfile(value: unknown): value is Profile {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.name === "string" &&
    typeof value.displayName === "string" &&
    typeof value.headline === "string" &&
    typeof value.location === "string" &&
    typeof value.summary === "string" &&
    typeof value.photoUrl === "string" &&
    value.photoUrl.trim() !== "" &&
    typeof value.disclosure === "string" &&
    typeof value.placeholder === "boolean" &&
    Array.isArray(value.focusAreas) &&
    value.focusAreas.every(isFocusArea) &&
    Array.isArray(value.skills) &&
    value.skills.every((skill) => typeof skill === "string") &&
    Array.isArray(value.starters) &&
    value.starters.every((starter) => typeof starter === "string" && starter.trim() !== "") &&
    typeof value.openingMessage === "string" &&
    value.openingMessage.trim() !== "" &&
    isLinks(value.links) &&
    (value.projects === undefined ||
      (Array.isArray(value.projects) && value.projects.every(isProject))) &&
    (value.audience === undefined || isAudienceMeta(value.audience))
  );
}

function isProject(value: unknown): value is ProfileProject {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id.trim() !== "" &&
    typeof value.name === "string" &&
    value.name.trim() !== "" &&
    typeof value.url === "string" &&
    value.url.trim() !== "" &&
    typeof value.summary === "string" &&
    value.summary.trim() !== ""
  );
}

function isAudienceMeta(value: unknown): value is AudienceMeta {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    typeof value.company === "string"
  );
}

function isLinks(value: unknown): value is ProfileLinks {
  return (
    isRecord(value) &&
    typeof value.email === "string" &&
    typeof value.linkedin === "string" &&
    typeof value.github === "string" &&
    typeof value.phone === "string" &&
    typeof value.website === "string"
  );
}

function isFocusArea(value: unknown): value is FocusArea {
  return isRecord(value) && typeof value.title === "string" && typeof value.detail === "string";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
