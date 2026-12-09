// Canonical redirects that select the Go or Python API.
import { API_BACKEND_SITE_HOSTS, apiBackendFromSearch, resolveRequestHost } from "@/lib/profile";

/** Inputs for deciding a backend-host canonical redirect. */
export type BackendRedirectInput = {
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
 * Go is the default, so `?backend=go` is removed.
 * Returns null when the request is already canonical.
 */
export function backendRedirectUrl(input: BackendRedirectInput): string | null {
  const host = resolveRequestHost(input.hostHeader);
  const url = new URL(input.href);
  const requested = apiBackendFromSearch(input.search);
  const legacyPythonHost = host === API_BACKEND_SITE_HOSTS.python;

  if (legacyPythonHost) {
    url.hostname = "talktoben.ai";
    url.protocol = "https:";
    url.port = "";
  }

  if (requested === "python" || (legacyPythonHost && requested === null)) {
    url.searchParams.set("backend", "python");
  } else if (requested === "go") {
    url.searchParams.delete("backend");
  }

  if (url.toString() === new URL(input.href).toString()) {
    return null;
  }
  return url.toString();
}
