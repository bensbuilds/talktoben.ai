# TalkToBen

Next.js chat UI for [talktoben.ai](https://talktoben.ai) — a single-page site where visitors talk with an AI representation of Benjamin.

The browser talks to a separate HTTP API (`NEXT_PUBLIC_API_BASE_URL`). The reference implementation is [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go). Career notes and profile copy live in a private content store — not in this repo.

## Prerequisites

- Node.js 22+ (developed on Node.js 26)
- pnpm 12.16.1 (`corepack enable`)
- A running TalkToBen API (local Go API or deployed ECS service)

## Run locally

```powershell
pnpm install
# optional: copy .env.example → .env.local and set NEXT_PUBLIC_API_BASE_URL
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Default API origin is `http://localhost:8080`.

## Scripts

```powershell
pnpm typecheck
pnpm lint
pnpm build
```

## Deploy

Amazon ECS Express Mode. See [`docs/deploy.md`](docs/deploy.md). GitHub Actions builds and pushes `talktoben-web` to ECR on `main`.

## Related repos

| Repo | Role |
| --- | --- |
| [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go) | Reference Go API (OpenAPI + S3 content loader) |
| [`talktoben-api-python`](https://github.com/bensbuilds/talktoben-api-python) | FastAPI implementation of the same contract |
| `talktoben-knowledge` | Private career content → S3 |
