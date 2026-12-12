# Shivvilon School ERP

Multi-tenant Commercial School Management ERP Platform by **Shivvilon Solutions**.

## Approved Architecture Stack
- **Frontend:** Next.js (App Router) + React + TypeScript (Strict) + Tailwind CSS
- **Backend:** NestJS + TypeScript Microservices (DDD + Event-Driven)
- **Database:** MongoDB (Replica Set `rs0`, 1 isolated logical DB per service) + Prisma ORM
- **Messaging & Cache:** RabbitMQ (Transactional Outbox + DLQ) + Redis / BullMQ
- **Hosting & Storage:** Contabo Cloud VPS + Contabo Local Persistent Storage (`document-service` `StorageAdapter`)
- **Integrations:** Razorpay (Payments), MSG91 (SMS & WhatsApp)

## Documentation
Complete architecture, PRD, database ownership, API/event contracts, security plan, and roadmap live in [`docs/`](./docs).
