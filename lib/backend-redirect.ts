// Canonical redirects that select the Go or Python API.
import { apiBackendFromSearch } from "@/lib/profile";

/** Inputs for deciding a backend-query canonical redirect. */
export type BackendRedirectInput = {
  /** Request query string, with or without a leading `?`. */
  search: string;
  /** Absolute request URL used as the redirect base (path, query, hash kept). */
  href: string;
};

/**
 * Canonicalize the API selector onto `?backend=`.
 * Go is the default, so `?backend=go` is removed.
 * Returns null when the request is already canonical.
 */
export function backendRedirectUrl(input: BackendRedirectInput): string | null {
  const url = new URL(input.href);
  const requested = apiBackendFromSearch(input.search);

  if (requested === "go") {
    url.searchParams.delete("backend");
  }

  if (url.toString() === new URL(input.href).toString()) {
    return null;
  }
  return url.toString();
}
