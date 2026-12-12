# Multi-Tenancy & Tenant Isolation Architecture (Deliverable 12 — Part 1)

## 1. Tenant Hierarchy
- **Organization (`tenantId`):** Commercial SaaS customer (e.g., a School Trust or standalone School).
- **School (`schoolId`):** Distinct school entity under an Organization (supports multiple schools under one SaaS account).
- **Campus (`campusId`):** Physical branch of a School.

## 2. Isolation Enforcement Layers

| Layer | Mechanism | Guarantee |
|---|---|---|
| **1. Edge / API Gateway** | JWT contains `userId` and allowed `tenantMemberships`. Active `x-tenant-id` / `x-campus-id` header is verified against server-side session/membership cache in Redis. | Client-spoofed tenant headers are rejected (`403 Forbidden`) before reaching downstream services. |
| **2. Application / Service** | NestJS `TenantContextGuard` + `AsyncLocalStorage` extracts verified `tenantId`, `schoolId`, `campusId`, `userId`, and `roles`. | Every service method requires explicit `TenantContext`. |
| **3. Database / Prisma** | Every tenant-owned MongoDB collection includes `tenantId String` (and `schoolId`/`campusId` where applicable) with compound indexes `{ tenantId: 1, ... }`. A shared Prisma Client Extension automatically injects `tenantId` filters on all reads/writes. | Prevents accidental cross-tenant queries even if a developer omits a `where` clause. |
| **4. Cache & Storage** | Redis keys prefixed `t:{tenantId}:...`; Contabo local storage paths prefixed `/data/storage/tenants/{tenantId}/schools/{schoolId}/...` with path-traversal protection and signed access tokens. | Zero cache poisoning or cross-tenant file exposure. |
| **5. Events** | Every RabbitMQ event envelope mandates `tenantId` in metadata; consumers validate `tenantId` before processing. | Event-driven projections remain strictly isolated. |
