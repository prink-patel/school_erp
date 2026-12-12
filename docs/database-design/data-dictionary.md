# Data Dictionary & Conventions (MongoDB + Prisma)

## 1. Standard Field Conventions
- **Primary Keys:** `id String @id @default(uuid()) @map("_id")` (UUIDv4/v7 string as MongoDB `_id` for clean cross-service correlation and API URLs without exposing BSON ObjectId timestamps).
- **Multi-Tenancy:** `tenantId String` (indexed on every tenant-owned collection), plus `schoolId String?` and `campusId String?` where scoped.
- **Timestamps:** `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`, `deletedAt DateTime?` (soft delete only on master entities; never on financial ledgers or published results).
- **Monetary Values:** `*Paise Int` or `BigInt` (e.g., `amountPaise = 150000` represents ₹1,500.00). Never use `Float`.
- **Audit Fields:** `createdBy String?`, `updatedBy String?` on operational collections.

## 2. Sensitive Data Classification
- **PII (Encrypted / Masked in logs):** Guardian phone/email, student DOB, residential address, employee bank details.
- **Prohibited / Restricted:** Aadhaar numbers are NOT stored in core student/staff collections. Government IDs (APAAR, UDISE+) are stored only when authorized and encrypted at rest.
