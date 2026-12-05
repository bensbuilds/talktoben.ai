import { apiBackendFromSearch, LEGACY_PYTHON_SITE_HOST, resolveRequestHost } from "@/lib/profile";

/** Inputs for deciding a backend-host or `?lang=` canonical redirect. */
export type LangRedirectInput = {
  /** Request query string, with or without a leading `?`. */
  search: string;
  /** `Host` or `X-Forwarded-Host` value from the request. */
  hostHeader: string | null | undefined;
  /** Absolute request URL used as the redirect base (path, query, hash kept). */
  href: string;
};

/**
 * Canonicalize the API selector onto `talktoben.ai` and `?backend=`.
 * `python.talktoben.ai` redirects to the apex with `?backend=python`.
 * `?lang=` is rewritten to `?backend=`, and Go (the default) drops the parameter.
 * Returns null when the request is already canonical.
 */
export function langRedirectUrl(input: LangRedirectInput): string | null {
  const host = resolveRequestHost(input.hostHeader);
  const url = new URL(input.href);
  const requested = apiBackendFromSearch(input.search);
  const legacyPythonHost = host === LEGACY_PYTHON_SITE_HOST;

  if (legacyPythonHost) {
    url.hostname = "talktoben.ai";
    url.protocol = "https:";
    url.port = "";
  }

  url.searchParams.delete("lang");
  if (requested === "python" || (legacyPythonHost && requested === null)) {
    url.searchParams.set("backend", "python");
  } else if (requested === "go" || url.searchParams.get("backend") === "go") {
    url.searchParams.delete("backend");
  }

  if (url.toString() === new URL(input.href).toString()) {
    return null;
  }
  return url.toString();
}
