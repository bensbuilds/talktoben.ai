---
name: talktoben-ui
description: Standards and workflows for the TalkToBen Next.js UI (talktoben.ai). Use when editing the public frontend, CI/Docker for the UI, profile fallbacks, chat client code, the README, deploy docs, or the Under the Hood section.
---

# TalkToBen UI skill

## Hard rules

1. **No private content in git** — knowledge Markdown, audience overlays, OpenAI keys, and private email/phone stay out of this repo. Runtime profile/contact comes from the API. Do not commit screenshots that show private contact.
2. **Read Next 16 docs first** — `node_modules/next/dist/docs/` and root `AGENTS.md` beat training data.
3. **OpenAPI alignment** — profile/chat types track `talktoben-api-go` / `talktoben-api-python` `openapi.yaml`.

## Quality bar

1. **100% test coverage** of `lib/`, `components/`, and `app/` (Vitest: statements, branches, functions, and lines, per file). Prefer unit tests for pure helpers; component tests use jsdom (`/** @vitest-environment jsdom */`). Gate with `pnpm test:coverage`. `middleware.ts` and `next.config.ts` stay out: middleware only adapts the request for `lib/backend-redirect.ts`, and the Next config is build setup. Generated `types/openapi.d.ts` stays out too.
2. **100% JSDoc** on exported symbols in `lib/` (and new shared modules). Each of those files also starts with a one-line summary. Keep comments short and accurate. CI runs `pnpm docs:check`.
3. **No smells** — `pnpm format` (Biome) then `pnpm format:check`, `pnpm lint`, `pnpm typecheck` clean. No dead exports or unused deps. Run format **before** opening or updating a PR; CI fails on format drift alone.
4. Browser chat calls `NEXT_PUBLIC_API_BASE_URL` directly (SSE). Do not proxy chat through Route Handlers unless intentionally changing the ADR.
5. Root `middleware.ts` stays a thin Next adapter; put redirect/routing decisions in `lib/` (e.g. `backend-redirect.ts`) so they stay under the coverage gate.
6. Visitor behavior (chat, streaming, keyboard, `/` and `/embed`, phone and desktop) and appearance parity live in `e2e/` and run with `pnpm test:e2e` (Playwright `chromium` project). Axe WCAG A/AA scans are `pnpm test:e2e:a11y` — required locally when you run them, **report-only in CI** (`continue-on-error`). Playwright is separate from the Vitest coverage gate. `PLAYWRIGHT_BASE_URL` points the visitor specs at another frontend. Next.js still starts on port 3100 so the layout and appearance specs can compare both pages. That other app must call the fixture API the suite starts. `e2e/parity-gaps.spec.ts` locks theme query/postMessage, offline profile, Markdown code, Ask Ben, Under the Hood scroll, user linkification, and the skip link. `e2e/surface-parity.spec.ts` locks Under the Hood inner regions, its copy, and the open developer panel. Extend either spec when a visitor path must stay locked.
7. **Frontend parity** — visitor UX here must match `talktoben-ui-angular`. Port layout, chrome, copy, and chat behavior to Angular in the same effort (paired PRs) unless Notes defer it. Cross-frontend e2e is necessary but not sufficient for paths the suite does not assert.
8. **Under the Hood / chrome layout** — change Next and Angular together. Pixel parity uses a **4px** tolerance (`e2e/pixel-tolerance.ts`) and runs on **desktop and phone**. A spacing tweak that fixes one viewport can break the other. Do not share CSS selectors across unrelated hood blocks (for example intro paragraph gaps must not also change Extras). Angular already uses `calc(... - Npx)` comments where Geist/line boxes diverge from Next — prefer that pattern over guessing opposite fixes.

## Local checks

```powershell
pnpm format
pnpm format:check
pnpm lint
pnpm docs:check
pnpm typecheck
pnpm test:coverage
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:e2e:a11y
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8080"; pnpm build
```

Format with Biome (`pnpm format`); lint with ESLint; unit tests with Vitest; browser tests with Playwright. For Under the Hood or chrome spacing, run cross-frontend e2e (or the layout / surface-parity specs) against the paired Angular branch before relying on CI.

## Deploy notes

- Image: ECR `talktoben-web`; `NEXT_PUBLIC_API_BASE_URL` is a **build-arg**.
- Node **22** in Dockerfile and CI (not 26).
- `/embed` is the iframe surface (`frame-ancestors *`); `/` stays self-framed only. Both send HSTS, `nosniff`, a strict referrer policy, and a locked-down permissions policy. `poweredByHeader` stays off.

## Docs

Update these in the same change when the facts they state change. Follow `portfolio-docs` for the cross-repo map.

- `README.md` matches `docs/deploy.md`: one image serves `talktoben.ai` (Go API). `?backend=python` calls the Python API. Markdown and `.cursor/` pushes skip the image rollout.
- `components/under-the-hood.tsx` names the live routes (`GET /api/profile`, `POST /api/chat`, `POST /api/ask-ben`), SSE, S3 reload, `/embed`, and storage: the transcript stays in the browser, the API logs the latest question, and a gap reply can be sent to the real Ben.
- If that visitor copy changes, update `talktoben-knowledge` `knowledge/site.md` in the same effort. Keep the exact words `Under the Hood`.

## Related

- Twin UI: `talktoben-ui-angular` (keep visitor UX aligned)
- APIs: `talktoben-api-go` (reference), `talktoben-api-python` (twin)
- Content: private `talktoben-knowledge`
- Rule: `.cursor/rules/frontend-parity.mdc`
