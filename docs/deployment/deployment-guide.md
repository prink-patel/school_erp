# Cloud Deployment Architecture (Blueprint)

- **Containerization:** Multi-stage production `Dockerfile` per Next.js app and NestJS microservice (non-root user, healthchecks).
- **Ingress:** Nginx / Cloud Load Balancer with TLS 1.3, HTTP/2, security headers, and rate limiting.
- **CI/CD (GitHub Actions):**
  1. PR Check: `turbo lint`, `turbo typecheck`, `turbo test`, Prisma schema validation.
  2. Build & Push: Docker images tagged with git SHA pushed to container registry.
  3. Deploy: Rolling/Blue-Green deployment with automated pre-deploy `prisma migrate deploy` job.
- **Observability:** OpenTelemetry Collector -> Prometheus (metrics) + Grafana (dashboards) + Loki/CloudWatch (structured JSON logs).
