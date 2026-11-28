# TalkToBen

Next.js chat UI for [talktoben.ai](https://talktoben.ai) — a single-page site where visitors talk with an AI representation of Benjamin.

The browser talks to a separate HTTP API (`NEXT_PUBLIC_API_BASE_URL`). The reference implementation is [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go). Career notes and profile copy live in a private content store — not in this repo.

## Prerequisites

- Node.js **22** (CI + Docker; local 22+ is fine)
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
pnpm format:check
pnpm lint
pnpm typecheck
pnpm build
```

Agent standards live in `.cursor/rules/` and `.cursor/skills/talktoben-ui/`.

## Deploy

Amazon ECS Express Mode. See [`docs/deploy.md`](docs/deploy.md). GitHub Actions builds and pushes `talktoben-web` to ECR on `main`.

## Related repos

| Repo | Role |
| --- | --- |
| [`talktoben-openapi`](https://github.com/bensbuilds/talktoben-openapi) | Shared HTTP contract |
| [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go) | Reference Go API (S3 content loader) |
| [`talktoben-api-python`](https://github.com/bensbuilds/talktoben-api-python) | FastAPI twin of the same contract |
| `talktoben-knowledge` | Private career content → S3 |
