# API Overview & Standards

## 1. Gateway Routing & Versioning
- All external HTTP traffic enters through `api-gateway` under `/api/v1/...`.
- Standard headers:
  - `Authorization: Bearer <access_token>`
  - `x-tenant-id: <uuid>` (verified against user's server-side memberships)
  - `x-campus-id: <uuid>` (optional/required depending on endpoint scope)
  - `x-correlation-id: <uuid>` (generated at gateway if absent)
  - `Idempotency-Key: <uuid>` (mandatory on payment, refund, and admission approval POSTs)

## 2. Standard Response Envelope
```json
{
  "success": true,
  "data": {},
  "meta": {
    "correlationId": "uuid",
    "timestamp": "2026-12-12T06:30:00.000Z",
    "pagination": { "page": 1, "limit": 20, "total": 120, "totalPages": 6 }
  }
}
```

## 3. Standard Error Envelope (RFC 7807 inspired)
```json
{
  "success": false,
  "error": {
    "code": "TENANT_ACCESS_DENIED",
    "message": "You do not have access to the requested campus.",
    "details": [],
    "correlationId": "uuid"
  }
}
```

## 4. OpenAPI Documentation
Each NestJS service exposes Swagger/OpenAPI JSON at `/internal/docs-json`, aggregated by `api-gateway` in non-production environments.
