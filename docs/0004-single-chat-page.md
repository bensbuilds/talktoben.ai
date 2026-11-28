# ADR 0004: Single chat page

## Status

Accepted

## Context

TalkToBen is a portfolio conversation surface, not a multi-route marketing site.

## Decision

One primary page: chat is the product. About/profile rail and starters live on that page. No separate marketing routes required for v1.

## Consequences

Keep the first viewport focused; avoid dashboard clutter. Deep links use query params (e.g. `?for=` audience overlays).
