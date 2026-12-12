# Architecture Decision Records (ADRs) & Technical Risks (Deliverable 15)

## ADR-001: Database Ownership & ORM (Approved)
- **Decision:** **MongoDB** (configured as a **Replica Set** `rs0` to support multi-document ACID transactions) with **Prisma ORM** (`provider = "mongodb"`); 15 isolated logical databases (one per stateful microservice) with per-service MongoDB users/roles.
- **Rationale:** Approved by product leadership. Replica Set enables Prisma `$transaction` for the Transactional Outbox pattern and atomic financial ledger updates.

## ADR-002: Currency & Financial Precision (Approved)
- **Decision:** All monetary values (fees, concessions, fines, payments, refunds, payroll) use integer **paise** (`Int` / `BigInt` in Prisma/MongoDB).
- **Rationale:** Eliminates IEEE-754 floating-point rounding errors in financial ledgers and reconciliation.

## ADR-003: Asynchronous Eventing with Transactional Outbox (Approved)
- **Decision:** RabbitMQ + Transactional Outbox pattern per service using MongoDB Replica Set transactions.
- **Rationale:** Prevents dual-write inconsistency between database commits and RabbitMQ publishes.

## ADR-004: Monorepo Tooling (Approved)
- **Decision:** `pnpm` workspaces + Turborepo.
- **Rationale:** Fast workspace linking, strict dependency isolation, cached builds/tests across 4 Next.js apps, 16 NestJS services, and shared packages.

## ADR-005: Hosting & File Storage Strategy (Approved)
- **Decision:** **Contabo Cloud** VPS/VDS infrastructure with **Contabo Local Persistent Storage** (mounted Docker volumes managed by `document-service` behind a `StorageAdapter` interface) — no separate paid cloud object storage service (e.g., AWS S3) to minimize operational costs.
- **Rationale:** Reduces recurring SaaS/cloud storage charges while keeping `document-service` decoupled via `StorageAdapter` if external object storage is ever needed at higher scale.

---

## Resolved Stakeholder Decisions

| Decision Area | Approved Choice | Notes |
|---|---|---|
| **Cloud Infrastructure** | **Contabo Cloud** | Docker + Nginx reverse proxy on Contabo |
| **File / Document Storage** | **Local Storage on Contabo** | Persistent volume via `document-service` `StorageAdapter` (no separate S3 cost) |
| **Database & ORM** | **MongoDB (Replica Set) + Prisma** | 1 logical DB per service; compound `tenantId` indexes |
| **Payment Gateway** | **Razorpay** | Implemented as default adapter in `integration-service` |
| **SMS / WhatsApp Provider** | **MSG91** | Implemented as default adapter in `integration-service` |
| **Local Dev Profile** | **Staged Docker Compose** | Core infra (`mongodb`, `redis`, `rabbitmq`) + active milestone services |

---

## Technical Risks & Mitigations
1. **MongoDB Transactions Requirement:** Prisma transactions on MongoDB require a Replica Set. *Mitigation:* `docker-compose.yml` and Contabo setup initialize `rs0` automatically.
2. **Cross-Service Reporting:** No cross-DB joins. *Mitigation:* `reporting-analytics-service` maintains CQRS read-model collections updated via RabbitMQ events.
3. **Local Disk Capacity & Backups on Contabo:** Local storage requires disciplined backup & disk monitoring. *Mitigation:* Automated `mongodump` + `rsync`/Contabo snapshot backups and disk-usage alerts.
