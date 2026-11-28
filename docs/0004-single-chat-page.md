# ADR 0004: One chat page

## Status

Accepted

## Context

The first milestone shipped a profile-first landing page. TalkToBen’s product is a conversation with an AI representation of Benjamin. A separate home page and chat page would split the brand and force an extra click before the main interaction.

## Decision

The site is a single page. The brand, AI disclosure, suggested starters, and chat composer all live on `/`. Profile data still comes from `GET /api/profile`, but it frames the chat rather than standing alone as a brochure.

## Consequences

Recruiters land in the conversation immediately. Longer résumé-style content belongs in the knowledge base that grounds answers, or on a separate portfolio site that can reuse the same API.
