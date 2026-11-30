import { NextResponse, type NextRequest } from "next/server";
import {
  apiBackendFromSearch,
  resolveApiBackend,
  resolveRequestHost,
  siteHostForBackend,
} from "@/lib/profile";

/**
 * When `?lang=` names a twin that is not this host, send the visitor to the
 * matching production site (keeps each UI origin CORS-paired with its API).
 * Non-talktoben.ai hosts (local/dev) are left alone; `resolveApiBackend` still
 * honors `?lang=` for API selection there.
 */
export function middleware(request: NextRequest) {
  const lang = apiBackendFromSearch(request.nextUrl.search);
  if (!lang) {
    return NextResponse.next();
  }

  const hostHeader = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const host = resolveRequestHost(hostHeader);
  if (!host.endsWith("talktoben.ai")) {
    return NextResponse.next();
  }

  const current = resolveApiBackend(host);
  if (lang === current) {
    return NextResponse.next();
  }

  const target = request.nextUrl.clone();
  target.hostname = siteHostForBackend(lang);
  target.protocol = "https:";
  target.port = "";
  return NextResponse.redirect(target);
}

export const config = {
  matcher: ["/", "/embed"],
};
