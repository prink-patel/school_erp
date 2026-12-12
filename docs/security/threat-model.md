# Security Threat Model (Deliverable 12 — Part 2)

| Threat Category | Attack Vector | Mitigation |
|---|---|---|
| **Cross-Tenant Data Leak** | Spoofing `x-tenant-id` header or guessing UUIDs | Gateway verifies `tenantId` against user's server-side memberships; Prisma tenant-isolation extension + PostgreSQL RLS. |
| **Broken Object Level Auth (BOLA)** | Parent A requests `/students/{studentB}/report-card` | Service-level ownership check verifies guardian-student link in `admissions-student-service` / `identity-service`. |
| **Privilege Escalation** | Client modifies role claim or hits admin endpoint | Roles/permissions resolved server-side from `identity_db` (cached in Redis with version invalidation), never trusted from client body. |
| **Financial Tampering** | Modifying fee amount or double-submitting payment | Amounts computed server-side in integer paise; mandatory `Idempotency-Key` + gateway HMAC webhook signature verification. |
| **Credential / Session Theft** | Brute force, XSS token theft, privileged account compromise | Argon2id hashing, HttpOnly Secure SameSite cookies for web portals, short-lived JWT + rotating refresh tokens, mandatory MFA for Super Admin, Owner, Principal, Accountant. |
| **Insecure File Access** | Guessing S3 URLs for student birth certificates or TC | Private S3 buckets only; short-lived pre-signed URLs issued by `document-service` after RBAC + tenant check. |
| **Injection & Abuse** | SQLi, XSS, DoS on bulk endpoints | Parameterized Prisma queries, Zod input validation, CSP headers, Redis rate limiting at `api-gateway`. |
