# ADR 0001: Separate API process (multi-repo)

## Status

Accepted (updated after public split)

## Context

TalkToBen started as a monorepo. The public portfolio now splits UI and APIs.

## Decision

This repo is the Next.js UI only. Chat and profile come from a separate HTTP API (`talktoben-api-go` reference, optional `talktoben-api-python`). Contract: `talktoben-openapi`. Content: private `talktoben-knowledge`.

## Consequences

Locally run UI + API. Deploy UI and API independently. API keys never ship in the browser bundle.
