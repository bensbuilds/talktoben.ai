import {
  apiBackendFromSearch,
  resolveApiBackend,
  resolveRequestHost,
  siteHostForBackend,
} from "@/lib/profile";

/** Inputs for deciding a `?lang=` cross-host redirect. */
export type LangRedirectInput = {
  /** Request query string, with or without a leading `?`. */
  search: string;
  /** `Host` or `X-Forwarded-Host` value from the request. */
  hostHeader: string | null | undefined;
  /** Absolute request URL used as the redirect base (path, query, hash kept). */
  href: string;
};

/**
 * Build a cross-host redirect when `?lang=` disagrees with the current
 * talktoben.ai production host. Returns `null` when no redirect is needed
 * (missing/invalid lang, non-production host, Python twin unavailable, or
 * already on the matching twin).
 */
export function langRedirectUrl(input: LangRedirectInput): string | null {
  if (!apiBackendFromSearch(input.search)) {
    return null;
  }

  const host = resolveRequestHost(input.hostHeader);
  if (!host.endsWith("talktoben.ai")) {
    return null;
  }

  const current = resolveApiBackend(host);
  const desired = resolveApiBackend(host, input.search);
  if (desired === current) {
    return null;
  }

  const target = new URL(input.href);
  target.hostname = siteHostForBackend(desired);
  target.protocol = "https:";
  target.port = "";
  return target.toString();
}
