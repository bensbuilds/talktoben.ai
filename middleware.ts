import { NextResponse, type NextRequest } from "next/server";
import { backendRedirectUrl } from "@/lib/backend-redirect";

/**
 * Edge entry for `?backend=` canonicalization and the python.talktoben.ai redirect.
 * Decision logic lives in `lib/backend-redirect.ts` (unit-tested); this file only adapts
 * Next request/response.
 */
export function middleware(request: NextRequest) {
  const redirect = backendRedirectUrl({
    search: request.nextUrl.search,
    hostHeader: request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
    href: request.nextUrl.href,
  });
  if (!redirect) {
    return NextResponse.next();
  }
  return NextResponse.redirect(redirect);
}

/** Limit backend redirects to the full-site and embed entrypoints. */
export const config = {
  matcher: ["/", "/embed"],
};
