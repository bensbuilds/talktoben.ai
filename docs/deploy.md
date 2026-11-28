# Deploy TalkToBen UI

| Piece | Host | Notes |
| --- | --- | --- |
| This repo (Next.js) | Amazon ECS Express Mode | ECR `talktoben-web` |
| API | [`talktoben-api-go`](https://github.com/bensbuilds/talktoben-api-go) | ECR `talktoben-api` |

## Build

```powershell
docker build `
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://ta-6963d15ec9a74f99817cc152ca13b4b9.ecs.us-east-2.on.aws `
  -t talktoben-web .
```

`NEXT_PUBLIC_API_BASE_URL` is a **build-arg** so the browser bundle points at the API.

## Runtime env

| Env | Value |
| --- | --- |
| `PORT` | `3000` |
| `HOSTNAME` | `0.0.0.0` |

Health check: `GET /health`.

GitHub Actions OIDC role: `arn:aws:iam::513594860898:role/talktoben-github-actions-ecr`.
