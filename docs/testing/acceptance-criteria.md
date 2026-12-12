# Module Acceptance Criteria Template

Every milestone/module must satisfy all 8 criteria before being marked `Complete`:
1. **Frontend Complete:** All screens, forms, loading/empty/error states, responsive layout, zero dead buttons.
2. **Backend Complete:** Layered DDD implementation, OpenAPI docs, server-side validation, error handling.
3. **Database Complete:** Prisma schema, migrations, indexes, `tenant_id` isolation.
4. **Security Verified:** RBAC guards + cross-tenant denial tests passing.
5. **Events & Integration:** Outbox events published/consumed idempotently where applicable.
6. **Automated Tests Passing:** Unit + Integration + E2E smoke tests executed and green.
7. **Observability:** Structured logs with `correlationId` and health checks verified.
8. **Documentation Updated:** API, Event, DB, and Roadmap docs match implemented reality.
