# Deploy TalkToBen UI

| Piece | Host | Public URL |
| --- | --- | --- |
| This repo (Next.js) | Amazon ECS Express Mode | `https://talktoben.ai` (also `www`) |
| Go API (default) | [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go) | `https://api.talktoben.ai` |
| Python API | [`talktoben-api-python`](https://github.com/bensbuilds/talktoben-api-python) | `https://talktoben.ai/?backend=python` → `https://api.python.talktoben.ai` |

Express Mode fallback URLs \(keep for rollback\):

| Service | Express URL |
| --- | --- |
| Web | `https://ta-db184434d1bd4364a8a4bb7221b64281.ecs.us-east-2.on.aws` |
| Go API | `https://ta-6963d15ec9a74f99817cc152ca13b4b9.ecs.us-east-2.on.aws` |
| Python API | `https://ta-27d1d9538e1945a2a79a4d5de9c1286b.ecs.us-east-2.on.aws` |

## Build

Bake the **public API origins** into the client bundle (build-args, not runtime env):

```powershell
docker build `
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.talktoben.ai `
  --build-arg NEXT_PUBLIC_PYTHON_API_BASE_URL=https://api.python.talktoben.ai `
  -t talktoben-web .
```

GitHub Actions builds with both. The UI picks Python when the query is `?backend=python`. `https://python.talktoben.ai` redirects to `https://talktoben.ai/?backend=python`.

## Runtime env

| Env | Value |
| --- | --- |
| `PORT` | `3000` |
| `HOSTNAME` | `0.0.0.0` |

Health check: `GET /health`.

Express replaces tasks one at a time, so two images can serve traffic together for a short window. Each image has its own `/_next/static` files. If the browser gets the page from one image and a script from the other, it reloads once and asks again. A second failure stays on the error screen instead of looping.

## Custom domain (ECS Express + Route 53)

Prefer [`talktoben-infra`](https://github.com/bensbuilds/talktoben-infra) for DNS records and ALB custom-domain overlays (listener cert / host-header rules). This checklist is for operators; the CLI cutover doc is emergency/historical.

DNS for `talktoben.ai` is a Route 53 hosted zone. The Express ALB serves:

- `talktoben.ai` / `python.talktoben.ai` → web target group
- `www.talktoben.ai` → 301 redirect to `https://talktoben.ai` (path + query preserved)
- `api.talktoben.ai` → Go API target group
- `api.python.talktoben.ai` → Python API target group

Cutover checklist:

1. Registrar nameservers → Route 53 delegation set for the zone.
2. ACM certificate covering the hosts above reaches **ISSUED**.
3. Attach that cert to the Express ALB HTTPS listener; add the custom hosts on the existing host-header listener rules.
4. Set Go `CORS_ALLOWED_ORIGIN` to the Next.js and Angular origins, and Python `CORS_ALLOWED_ORIGIN` to those same page origins (exact origins; no `*`). The page calls the Python API from `talktoben.ai`, not from a separate site host.
5. Redeploy the web image with both `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_PYTHON_API_BASE_URL`.
6. Smoke: apex + Go health/chat; `https://python.talktoben.ai` redirects to `https://talktoben.ai/?backend=python`; `https://api.python.talktoben.ai/health`.

Step-by-step CLI commands: [`custom-domain-cutover.md`](custom-domain-cutover.md).

GitHub Actions OIDC role: `arn:aws:iam::513594860898:role/talktoben-github-actions-ecr`.

## Embed

Other sites (e.g. whoisben.dev) iframe `https://talktoben.ai/embed`. Prefer `https://talktoben.ai/embed`; Express `/embed` remains as a fallback.
