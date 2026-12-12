# Pending Tasks & Next Actions

## Immediate Next Step (Before Phase 1)
1. User review and approval of Phase 0 Architectural Blueprint (`docs/`).
2. Resolution of the 5 open decisions in [architecture-decisions.md](file:///c:/Users/prink/Documents/project/school_erp/docs/system-architecture/architecture-decisions.md):
   - Cloud provider & object storage target
   - Default Indian payment gateway (Razorpay / PayU / Cashfree)
   - Default SMS / WhatsApp provider
   - Confirmation of Prisma ORM across all 16 services
   - Local developer workstation RAM/Docker profile confirmation

## Phase 1 Backlog (Ready to Start Upon Approval)
- Initialize `pnpm-workspace.yaml`, `turbo.json`, root `package.json`, `tsconfig.json`, `.gitignore`, `.env.example`.
- Create shared packages (`design-tokens`, `ui`, `shared-types`, `validation`, `logger`, `observability`, `api-contracts`, `event-contracts`, `api-client`, `auth-client`).
- Create `infrastructure/docker/` & `docker-compose.yml` (PostgreSQL with 16 logical DBs, Redis, RabbitMQ, MinIO, Nginx).
- Implement `api-gateway`, `identity-service`, and `tenant-school-service` with full tests.
- Scaffold `platform-admin-web` and `school-erp-web` auth + dashboard shells.
