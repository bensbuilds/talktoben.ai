# Deploy TalkToBen UI

| Piece | Host | Public URL |
| --- | --- | --- |
| This repo (Next.js) | Amazon ECS Express Mode | `https://talktoben.ai` (also `www`) |
| Go API | [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go) | `https://api.talktoben.ai` |

Until custom DNS finishes propagating, the Express URLs still work:

| Service | Express URL |
| --- | --- |
| Web | `https://ta-db184434d1bd4364a8a4bb7221b64281.ecs.us-east-2.on.aws` |
| Go API | `https://ta-6963d15ec9a74f99817cc152ca13b4b9.ecs.us-east-2.on.aws` |

## Build

Bake the **public API origin** into the client bundle (build-arg, not a runtime env):

```powershell
docker build `
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.talktoben.ai `
  -t talktoben-web .
```

While cutover is in progress you may still build against the Express API URL. After DNS + CORS point at the custom domain, rebuild with `https://api.talktoben.ai`.

## Runtime env

| Env | Value |
| --- | --- |
| `PORT` | `3000` |
| `HOSTNAME` | `0.0.0.0` |

Health check: `GET /health`.

## Custom domain (ECS Express + Route 53)

DNS for `talktoben.ai` is a Route 53 hosted zone. The Express ALB serves:

- `talktoben.ai` / `www.talktoben.ai` → web target group
- `api.talktoben.ai` → Go API target group

Cutover checklist:

1. Registrar nameservers → Route 53 delegation set for the zone.
2. ACM certificate for `talktoben.ai`, `www.talktoben.ai`, `api.talktoben.ai` reaches **ISSUED**.
3. Attach that cert to the Express ALB HTTPS listener; add the custom hosts on the existing host-header listener rules.
4. Set API `CORS_ALLOWED_ORIGIN=https://talktoben.ai` (exact origin; no `*`).
5. Redeploy the web image with `NEXT_PUBLIC_API_BASE_URL=https://api.talktoben.ai`.
6. Smoke: `https://talktoben.ai/health`, `https://api.talktoben.ai/health`, chat + `/embed`.

Step-by-step CLI commands: [`custom-domain-cutover.md`](custom-domain-cutover.md).

GitHub Actions OIDC role: `arn:aws:iam::513594860898:role/talktoben-github-actions-ecr`.

## Embed

Other sites (e.g. whoisben.dev) iframe `https://talktoben.ai/embed`. Until DNS cutover completes, the Express web `/embed` URL works the same.
