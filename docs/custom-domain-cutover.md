# Custom domain cutover — `talktoben.ai`

Long-lived ALB custom-domain overlays (listener certificate + host-header rules / www redirect) are managed in [`talktoben-infra`](https://github.com/bensbuilds/talktoben-infra) (`live/prod/alb_custom_domain.tf`). Prefer Terraform for changes; keep this checklist for historical cutover and emergency CLI.

Run this when public DNS for `talktoben.ai` shows the Route 53 nameservers (not `dns1/dns2.registrar-servers.com`) and ACM is **ISSUED**.

| Resource | Value |
| --- | --- |
| Hosted zone | `Z02048591LE9N97QRWHMU` |
| ACM cert (us-east-2) | `arn:aws:acm:us-east-2:513594860898:certificate/448f0bae-9501-4acb-9540-12a7253c230e` |
| ALB | `ecs-express-gateway-alb-d48a26e6` |
| Listener | HTTPS `:443` on that ALB |
| Web Express host | `ta-db184434d1bd4364a8a4bb7221b64281.ecs.us-east-2.on.aws` |
| Go API Express host | `ta-6963d15ec9a74f99817cc152ca13b4b9.ecs.us-east-2.on.aws` |
| Web rule priority | `44890` |
| API rule priority | `44990` |

## 0. Preconditions

```powershell
# Expect awsdns-* nameservers
Resolve-DnsName talktoben.ai -Type NS -Server 8.8.8.8

aws acm describe-certificate `
  --region us-east-2 `
  --certificate-arn arn:aws:acm:us-east-2:513594860898:certificate/448f0bae-9501-4acb-9540-12a7253c230e `
  --query Certificate.Status --output text
# Expect: ISSUED
```

## 1. Attach ACM cert to the ALB listener

```powershell
$listenerArn = "arn:aws:elasticloadbalancing:us-east-2:513594860898:listener/app/ecs-express-gateway-alb-d48a26e6/bef4428b64d89dd5/d569dc1775febec5"
$certArn = "arn:aws:acm:us-east-2:513594860898:certificate/448f0bae-9501-4acb-9540-12a7253c230e"

aws elbv2 add-listener-certificates --region us-east-2 `
  --listener-arn $listenerArn `
  --certificates CertificateArn=$certArn
```

## 2. Add custom hosts on Express listener rules

Web rule (keep Express host **and** custom hosts):

```powershell
$webRuleArn = "arn:aws:elasticloadbalancing:us-east-2:513594860898:listener-rule/app/ecs-express-gateway-alb-d48a26e6/bef4428b64d89dd5/d569dc1775febec5/54b6cc50420a67af"

aws elbv2 modify-rule --region us-east-2 --rule-arn $webRuleArn --conditions @(
  "Field=host-header,HostHeaderConfig={Values=[ta-db184434d1bd4364a8a4bb7221b64281.ecs.us-east-2.on.aws,talktoben.ai,www.talktoben.ai]}"
)
```

Go API rule:

```powershell
$apiRuleArn = "arn:aws:elasticloadbalancing:us-east-2:513594860898:listener-rule/app/ecs-express-gateway-alb-d48a26e6/bef4428b64d89dd5/d569dc1775febec5/80ba23676a3835a2"

aws elbv2 modify-rule --region us-east-2 --rule-arn $apiRuleArn --conditions @(
  "Field=host-header,HostHeaderConfig={Values=[ta-6963d15ec9a74f99817cc152ca13b4b9.ecs.us-east-2.on.aws,api.talktoben.ai]}"
)
```

If the CLI rejects that condition shape, edit the same host-header rules in the ECS/ALB console (Add OR value) as in the [Express custom domain guide](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-advanced-customization.html).

## 3. Point API CORS at the site origin

Update the Go Express service env `CORS_ALLOWED_ORIGIN` to `https://talktoben.ai` (exact; no trailing slash). Keep other env/secrets unchanged, then wait for the service to stabilize.

```powershell
# Inspect current config first
aws ecs describe-express-gateway-service `
  --service-arn arn:aws:ecs:us-east-2:513594860898:service/default/talktoben-api `
  --region us-east-2

# Then update via console or:
# aws ecs update-express-gateway-service ... with primary-container environment including CORS_ALLOWED_ORIGIN=https://talktoben.ai
```

Match whatever pattern `.github/workflows/deploy.yml` already uses for Express updates.

## 4. Rebuild the UI against `api.talktoben.ai`

`NEXT_PUBLIC_API_BASE_URL` is a **build-arg**. Either:

- Push a commit that changes the deploy workflow / build-arg default to `https://api.talktoben.ai`, or
- Manually build/push and roll the Express web service:

```powershell
Set-Location C:\Repos\talktoben.ai-public
docker build --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.talktoben.ai -t talktoben-web .
# tag + push to ECR, then update-express-gateway-service (same as Actions deploy)
```

Prefer fixing the GitHub Actions build-arg and redeploying from `main`.

## 5. Update whoisben.dev widget URLs (if still on Express)

In `whoisben.dev` `index.html`, set the floating Talk to Ben widget iframe `data-src` and “Full site” href to:

- `https://talktoben.ai/embed`
- `https://talktoben.ai`

Open a PR on whoisben.dev if that change is not already on `main`.

## 6. Smoke test

```powershell
curl.exe -sS https://talktoben.ai/health
curl.exe -sS https://www.talktoben.ai/health
curl.exe -sS https://api.talktoben.ai/health
curl.exe -sS https://api.talktoben.ai/api/profile
curl.exe -sS -o NUL -w "%{http_code}" https://talktoben.ai/embed
curl.exe -sS https://python.talktoben.ai/health
curl.exe -sS https://api.python.talktoben.ai/health
curl.exe -sS https://api.python.talktoben.ai/api/profile
```

In a browser:

1. Open `https://talktoben.ai` — send a starter; stream should work (Go API / CORS).
2. Open `https://python.talktoben.ai` — it redirects to `https://talktoben.ai/?backend=python`, which calls the Python API (`api.python.talktoben.ai`).
3. Open `https://talktoben.ai/embed` — chat-only chrome.
4. Open `https://whoisben.dev` — click the floating **TalkToBen AI** control; the chat panel loads.

## Rollback

- Remove custom host values from the listener rules (leave Express hosts).
- Set `CORS_ALLOWED_ORIGIN` back to the Express web origin.
- Rebuild UI with the Express API URL as `NEXT_PUBLIC_API_BASE_URL`.
