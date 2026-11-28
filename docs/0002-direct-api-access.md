# ADR 0002: The browser calls the API directly

## Status

Accepted (updated)

## Context

Proxying chat through Next.js risks cutting long SSE streams. Profile can load server-side without CORS.

## Decision

Browser chat posts to `NEXT_PUBLIC_API_BASE_URL` (SSE). Profile fetch on the landing Server Component is server-to-server. CORS allows one site origin on the API.

## Consequences

Same client path in local and production. Streaming stays direct to the API.
