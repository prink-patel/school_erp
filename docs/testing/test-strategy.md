# Testing Strategy & Architecture (Deliverable 13)

## 1. Testing Pyramid
1. **Unit Tests (Vitest / Jest):** Domain entities, grading calculators (CBSE/ICSE/GSEB), paise fee/late-fee/concession math, Zod schemas, RBAC guards. Target: >= 85% coverage on domain/application layers.
2. **Integration Tests (Testcontainers / Real PostgreSQL + RabbitMQ + Redis):** Repository queries, Prisma migrations, tenant isolation enforcement, outbox publishing, idempotent consumer handling, gateway auth/routing.
3. **End-to-End Tests (Playwright):** Critical user journeys across all 4 Next.js apps:
   - Tenant provisioning -> School setup -> Academic year creation
   - Enquiry -> Admission -> Student Creation -> Class Enrollment
   - Daily attendance marking -> Parent portal visibility
   - Fee structure -> Online/counter payment -> Receipt PDF
   - Marks entry -> Principal approval -> Published Report Card
4. **Security Tests:** Automated cross-tenant access denial tests (every endpoint tested with foreign `tenantId`), RBAC matrix boundary tests, webhook signature tampering tests.
5. **Performance Tests (k6):** Bulk student import (5,000 rows), morning attendance rush (concurrent teachers), fee payment peak, dashboard aggregations.

## 2. CI Gate Policy
No PR or milestone is marked complete unless lint, TypeScript strict typecheck, unit tests, and affected integration tests pass in GitHub Actions.
