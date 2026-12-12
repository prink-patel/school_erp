# System Overview & Monorepo Structure (Deliverables 4 & 6)

## 1. Architectural Style
- **Monorepo:** Turborepo + `pnpm` workspaces for unified dependency management, shared packages, and cached builds/tests.
- **Frontend:** 4 purpose-built Next.js (App Router, React, TypeScript strict mode, Tailwind CSS) applications sharing `@shivvilon/ui`, `@shivvilon/design-tokens`, `@shivvilon/api-client`, and `@shivvilon/validation`.
- **Backend:** 16 independently deployable NestJS + TypeScript microservices following Domain-Driven Design (DDD) layered architecture (`domain`, `application`, `infrastructure`, `presentation`), each owning its own logical PostgreSQL database via Prisma ORM.
- **Communication:** Synchronous REST/HTTP behind `api-gateway` for immediate responses; Asynchronous RabbitMQ domain events (with Transactional Outbox + Idempotent Consumers + DLQ) for cross-service workflows; Redis + BullMQ for caching, rate limiting, and background jobs.

---

## 2. Complete Monorepo Folder Structure (Deliverable 6)

```text
shivvilon-school-erp/
│
├── apps/                                   # Frontend Next.js Applications
│   ├── platform-admin-web/                 # SaaS Super Admin Portal
│   ├── school-erp-web/                     # School Owner, Principal, Admin, Accountant, HR, Ops
│   ├── teacher-portal-web/                 # Teacher & Class Teacher Portal
│   └── family-portal-web/                  # Parent & Student Portal
│
├── services/                               # Independently Deployable NestJS Microservices
│   ├── api-gateway/                        # Ingress, JWT verification, tenant header injection, rate limit
│   ├── identity-service/                   # Auth, sessions, MFA, RBAC roles & permissions
│   ├── tenant-school-service/              # Organizations, schools, campuses, subscriptions, settings
│   ├── admissions-student-service/         # Enquiries, applications, students, guardians, TC, alumni
│   ├── academic-service/                   # Academic years, boards, classes, sections, subjects, timetable
│   ├── attendance-service/                 # Daily/period student attendance, staff attendance, leaves
│   ├── examination-service/                # Exams, marks, grading engine, results, report cards
│   ├── fees-finance-service/               # Fee structures, ledgers, payments, receipts, refunds, expenses
│   ├── staff-hr-service/                   # Employees, salary structures, payroll, payslips, recruitment
│   ├── communication-service/              # Notices, circulars, parent-teacher messaging, calendar
│   ├── notification-service/               # Multi-channel dispatch (SMS, Email, Push, WhatsApp)
│   ├── transport-service/                  # Vehicles, drivers, routes, stops, GPS telemetry
│   ├── library-inventory-service/          # Library catalog, issue/return, inventory, purchases, hostel
│   ├── document-service/                   # S3/Object storage metadata, certificates, ID cards
│   ├── reporting-analytics-service/        # Read-model aggregations, dashboards, async exports
│   └── integration-service/                # Payment gateways, SMS/Email/WhatsApp, RFID, APAAR/UDISE+/Tally
│
├── packages/                               # Shared Internal Libraries
│   ├── ui/                                 # Shared React component library (Tailwind + Radix/Accessible)
│   ├── design-tokens/                      # Colors, typography, spacing, radius, elevation tokens
│   ├── api-client/                         # Typed HTTP client with auth, retry, correlation-id headers
│   ├── auth-client/                        # Session helpers, RBAC permission hooks & guards
│   ├── api-contracts/                      # Shared OpenAPI / DTO TypeScript contracts
│   ├── event-contracts/                    # Versioned RabbitMQ event schemas & envelopes
│   ├── shared-types/                       # Common domain primitives (TenantId, MoneyPaise, Pagination)
│   ├── validation/                         # Shared Zod schemas (frontend forms + backend DTOs)
│   ├── logger/                             # Structured Pino logger with correlationId redaction
│   ├── observability/                      # OpenTelemetry tracing & Prometheus metrics helpers
│   ├── utilities/                          # Date/IST helpers, paise formatters, idempotency helpers
│   ├── eslint-config/                      # Shared ESLint rules
│   └── typescript-config/                  # Shared strict tsconfig bases
│
├── infrastructure/                         # Local & Cloud Infrastructure Configs
│   ├── docker/                             # Base Dockerfiles & compose overrides
│   ├── nginx/                              # Reverse proxy / TLS termination configs
│   ├── rabbitmq/                           # Exchanges, queues, DLQ definitions
│   ├── redis/                              # Redis config
│   ├── postgres/                           # Init scripts creating per-service logical DBs & roles
│   ├── monitoring/                         # Prometheus, Grafana, OpenTelemetry collector configs
│   ├── ci-cd/                              # Deployment scripts & Helm/compose templates
│   └── scripts/                            # Bootstrap, seed, backup, restore scripts
│
├── docs/                                   # Complete Living Documentation (Phase 0 Blueprint)
├── .github/workflows/                      # CI/CD pipelines (lint, typecheck, test, build, docker)
├── .env.example
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.json
└── docker-compose.yml
```

---

## 3. Next.js Application Architecture (Deliverable 4)

Every Next.js app (`platform-admin-web`, `school-erp-web`, `teacher-portal-web`, `family-portal-web`) follows a consistent feature-oriented architecture:

1. **Server Components by Default:** `src/app/` routes fetch initial data server-side via authenticated BFF/API calls, keeping secrets and internal service URLs out of browser bundles.
2. **Client Components Only for Interactivity:** Forms (`react-hook-form` + `@shivvilon/validation` Zod schemas), TanStack Table data grids, charts, modals, and TanStack Query mutations live in `src/features/<domain>/`.
3. **Zero Duplication:** UI primitives come from `@shivvilon/ui`; API calls go through `@shivvilon/api-client`; permission checks use `@shivvilon/auth-client` (while backend enforces all security).
4. **Mandatory Page States:** Every route implements `loading.tsx` (skeleton), `error.tsx` (recoverable boundary), empty states, and toast/inline feedback for mutations.
5. **Standard App Directory Layout:**
   - `src/app/(auth)/` — Login, MFA, Forgot/Reset Password
   - `src/app/(dashboard)/` — Authenticated shell with Sidebar, Topbar, Breadcrumbs, Global Search, Notification Center
   - `src/features/<module>/` — `components/`, `forms/`, `hooks/`, `services/`, `schemas/`, `types/`, `index.ts`
   - `src/lib/` — Server auth session, permission helpers, formatters
   - `src/providers/` — QueryClientProvider, ThemeProvider, AuthProvider
