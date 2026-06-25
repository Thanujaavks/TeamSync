# Cloud Architecture — TeamSync (Part E)

## Overview

This document describes how the three-tier TeamSync application would be deployed to AWS for a production workload. All infrastructure is defined as code (Terraform/CDK); no resources are provisioned for this assessment submission.

---

## Architecture Diagram

```
                              Internet
                                  │
                         ┌────────▼────────┐
                         │   CloudFront    │  CDN + WAF
                         │  Distribution  │
                         └────────┬────────┘
                                  │
              ┌───────────────────┼───────────────────┐
              │                   │                   │
     ┌────────▼──────┐   ┌────────▼──────┐   ┌────────▼──────┐
     │  S3 + Amplify │   │  App Runner   │   │ App Runner    │
     │  (Next.js)    │   │  (NestJS API) │   │  (Next.js    │
     │  Web App      │   │               │   │   BFF layer)  │
     └───────────────┘   └────────┬──────┘   └───────────────┘
                                  │
                    ┌─────────────▼──────────────┐
                    │        Amazon RDS           │
                    │  PostgreSQL 15 (Multi-AZ)  │
                    └─────────────────────────────┘
                                  │
                    ┌─────────────▼──────────────┐
                    │    ElastiCache (Redis)      │
                    │  Refresh token revocation  │
                    └─────────────────────────────┘
```

---

## Services

### Frontend — AWS Amplify / S3 + CloudFront

The Next.js web app is deployed via **AWS Amplify** (which handles SSR/ISR on Lambda@Edge). A **CloudFront distribution** sits in front, providing:
- Global CDN edge caching for static assets
- HTTPS termination with ACM certificate
- **WAF rules** to block OWASP Top 10 threats (SQLi, XSS, rate limiting)

### API — AWS App Runner

The NestJS API runs in **App Runner** containers pulled from an ECR private registry. App Runner handles:
- Auto-scaling from 0 to N instances based on concurrent requests
- Health checks (matching the `/api/docs` curl check in docker-compose)
- VPC connector to reach RDS and ElastiCache without public exposure

The multi-stage Dockerfile already targets `linux-musl-openssl-3.0.x` (Alpine), making ECR images ~60 MB.

### Database — Amazon RDS PostgreSQL

- **Multi-AZ** deployment for automatic failover
- Private subnet — no public endpoint
- Daily automated snapshots with 7-day retention
- The existing Prisma migrations run as a one-time ECS task during deployment (not on every container start)

### Session Storage — ElastiCache Redis

A Redis cluster stores a **refresh token revocation list**. When a user logs out, their refresh token JTI is added to Redis with a TTL matching the token expiry (7 days). The refresh endpoint checks Redis before issuing a new access token. This is an enhancement over the current stateless design and enables instant session invalidation.

### Mobile — Expo EAS Build + OTA

- **EAS Build** produces signed iOS/Android binaries in CI
- **Expo EAS Update** delivers JavaScript bundle OTA updates without app store review for minor patches
- Push notifications are routed through **Expo Push Notification Service** → APNs / FCM; no direct AWS SNS required at this scale

---

## CI/CD Pipeline (GitHub Actions)

```
Push to main
    │
    ├── lint + typecheck (all three packages)
    │
    ├── Backend tests (Jest, 24 unit tests)
    │
    ├── Docker build + push to ECR
    │
    ├── Prisma migrate deploy (ECS one-shot task)
    │
    ├── App Runner deploy (blue/green, zero-downtime)
    │
    └── Amplify deploy (Next.js web)
```

---

## Security Posture

| Concern | Mitigation |
|---------|-----------|
| XSS token theft | Access token in memory only; refresh in httpOnly cookie |
| CSRF on cookie | `SameSite=Strict` + Origin header check in Next.js middleware |
| Brute force login | WAF rate-limit rule on `POST /auth/login` (100 req/5 min per IP) |
| Secret management | AWS Secrets Manager; injected as env vars at container start |
| SQL injection | Prisma parameterised queries; no raw SQL |
| Dependency vulnerabilities | Dependabot PRs + `npm audit` in CI |
| Data at rest | RDS encryption enabled (AES-256 via KMS) |
| Data in transit | TLS 1.2+ enforced at CloudFront and App Runner |

---

## Cost Estimate (low-traffic startup)

| Service | Monthly cost (est.) |
|---------|---------------------|
| App Runner (API, min 1 instance) | ~$7 |
| Amplify (Next.js web) | ~$1 |
| RDS db.t3.micro Multi-AZ | ~$30 |
| ElastiCache cache.t3.micro | ~$15 |
| CloudFront (10 GB transfer) | ~$1 |
| ECR storage | ~$1 |
| **Total** | **~$55/month** |

This scales linearly with traffic; App Runner adds instances automatically and charges per vCPU-second.
