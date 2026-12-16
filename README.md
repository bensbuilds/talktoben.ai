# TalkToBen

Next.js chat UI for [talktoben.ai](https://talktoben.ai) — a single-page site where visitors talk with an AI representation of Benjamin.

The browser talks to a separate HTTP API (`NEXT_PUBLIC_API_BASE_URL`). The reference implementation is [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go). Career notes and profile copy live in a private content store — not in this repo.

![TalkToBen chat home](docs/images/chat-home.png)

![TalkToBen with ?for=example audience](docs/images/chat-audience.png)

Architecture: [`talktoben-openapi/docs/architecture.md`](https://github.com/bensbuilds/talktoben-openapi/blob/main/docs/architecture.md)

## Prerequisites

- Node.js **22** (CI + Docker; local 22+ is fine)
- pnpm 12.16.1 (`corepack enable`)
- A running TalkToBen API (local Go API or deployed ECS service)

## Run locally

Start an API first ([Go](https://github.com/bensbuilds/talktoben-api-go) or [Python](https://github.com/bensbuilds/talktoben-api-python)) with `CONTENT_DIR` pointing at `talktoben-knowledge`. Full steps: [`talktoben-openapi` local-dev](https://github.com/bensbuilds/talktoben-openapi/blob/main/docs/local-dev.md).

```powershell
pnpm install
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8080"
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and try [/?for=example](http://localhost:3000/?for=example).

`next dev` can also call a Python API on port 8081 (Go stays on 8080) without setting `NEXT_PUBLIC_PYTHON_API_BASE_URL`. Start it with `uv run uvicorn app.main:app --reload --port 8081`, then open the developer panel (Ctrl+Alt+D) and choose Python. The same panel can open the Angular twin (`ng serve` on port 4200, or `https://angular.talktoben.ai` in production) while keeping the path and API choice.

## Embed on another site

Use the chat-only route in an iframe (no CORS change required — the widget talks to talktoben.ai / your API from inside the frame):

```html
<iframe
  src="https://talktoben.ai/embed"
  title="TalkToBen AI"
  loading="lazy"
  style="width:100%;height:560px;border:0;border-radius:12px;"
  allow="clipboard-write"
></iframe>
```

Optional audience overlay: `/embed?for=example`. The Under the Hood `/embed` link keeps `for`, `backend=python`, and `theme` from the current page. Local preview: [http://localhost:3000/embed](http://localhost:3000/embed).

`/embed` allows framing from any origin (`frame-ancestors *`). The main `/` page does not. Every response also sends HSTS, `nosniff`, a strict referrer policy, and a locked-down permissions policy. The `X-Powered-By` header is off.

## Scripts

```powershell
pnpm format:check
pnpm lint
pnpm docs:check      # JSDoc on exported lib/ symbols, plus a file summary
pnpm typecheck
pnpm test:coverage   # Vitest; 100% of lib/, components/, and app/
pnpm test:e2e        # Playwright; install Chromium once (see below)
pnpm build
```

Quality bar (also in `.cursor/skills/talktoben-ui/`): 100% Vitest coverage of `lib/`, `components/`, and `app/` (statements, branches, functions, and lines, per file), JSDoc on exported `lib/` symbols (`pnpm docs:check`), Biome + ESLint clean. `middleware.ts` and `next.config.ts` stay outside that gate: the middleware only adapts the request for `lib/backend-redirect.ts`, and the Next config is build setup.

## Browser tests

`e2e/` is the shared visitor suite: chat, a streamed reply, keyboard use, `/` and `/embed`, a phone width plus a desktop width, and appearance parity (region boxes, portrait alignment, More menu type, scrollbar, message-field outline, tab icon, and the typing caret). Layout/appearance pixel gates allow a **4px** tolerance across frontends. `e2e/surface-parity.spec.ts` locks Under the Hood inner regions, its copy, and the open developer panel. Axe WCAG A/AA scans live in the Playwright `a11y` project (`pnpm test:e2e:a11y`); CI runs them as **report-only** (`continue-on-error`) so flakes do not block merges. Vitest remains the coverage gate for `lib/`, `components/`, and `app/`.

The suite starts a fixture API (`GET /api/profile`, `POST /api/chat` SSE) and this Next.js app on port 3100, using `.next-e2e` so it can run beside `pnpm dev`. Set `PLAYWRIGHT_BASE_URL` to run the visitor specs against another frontend. Next.js stays on port 3100 so the layout and appearance specs can compare both pages. That app must call the fixture. Set `ANGULAR_APP_DIR` and the suite starts the Angular app itself after the fixture is up. CI's cross-frontend job checks out `talktoben-ui-angular` at the same branch when that branch exists, and `main` otherwise, then does that.

```powershell
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:e2e:a11y
```

The fixture listens on `http://127.0.0.1:8099` (`FIXTURE_API_PORT` changes the port). Another frontend:

```powershell
$env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:4200"
pnpm test:e2e
```

## Deploy

Amazon ECS Express Mode. One image serves `https://talktoben.ai` (Go API `https://api.talktoben.ai`). `?backend=python` calls the Python API `https://api.python.talktoben.ai`. See [`docs/deploy.md`](docs/deploy.md) and the cutover checklist [`docs/custom-domain-cutover.md`](docs/custom-domain-cutover.md). GitHub Actions builds and pushes `talktoben-web` to ECR on `main`. A push that only changes Markdown or `.cursor/` skips that rollout.

## Related repos

| Repo | Role |
| --- | --- |
| [`talktoben-openapi`](https://github.com/bensbuilds/talktoben-openapi) | Shared HTTP contract |
| [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go) | Reference Go API (S3 content loader) |
| [`talktoben-api-python`](https://github.com/bensbuilds/talktoben-api-python) | FastAPI twin of the same contract |
| [`talktoben-infra`](https://github.com/bensbuilds/talktoben-infra) | Terraform for long-lived AWS resources |
| `talktoben-knowledge` | Private career content → S3 |
