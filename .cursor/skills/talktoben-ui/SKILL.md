---
name: talktoben-ui
description: Standards and workflows for the TalkToBen Next.js UI (talktoben.ai). Use when editing the public frontend, CI/Docker for the UI, profile fallbacks, or chat client code.
---

# TalkToBen UI skill

## Hard rules

1. **No private content in git** — knowledge Markdown, audience overlays, OpenAI keys, and private email/phone stay out of this repo. Runtime profile/contact comes from the API.
2. **Read Next 16 docs first** — `node_modules/next/dist/docs/` and root `AGENTS.md` beat training data.
3. **OpenAPI alignment** — profile/chat types track `talktoben-api-go` / `talktoben-api-python` `openapi.yaml`.

## Local checks

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8080"; pnpm build
```

Format with Biome (`pnpm format`); lint with ESLint.

## Deploy notes

- Image: ECR `talktoben-web`; `NEXT_PUBLIC_API_BASE_URL` is a **build-arg**.
- Node **22** in Dockerfile and CI (not 26).

## Related

- APIs: `talktoben-api-go` (reference), `talktoben-api-python` (twin)
- Content: private `talktoben-knowledge`
