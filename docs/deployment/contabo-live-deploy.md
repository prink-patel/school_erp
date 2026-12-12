# Deploying Shivvilon School ERP on Contabo Cloud (Live URL Guide)

## 1. Prerequisites on Contabo VPS (Ubuntu 22.04 / 24.04)
- Docker + Docker Compose plugin
- Node.js 22 LTS + `pnpm`
- Domain DNS A-records pointing to your Contabo IP:
  - `erp.yourdomain.com` -> `school-erp-web` (`:3000`)
  - `admin.yourdomain.com` -> `platform-admin-web` (`:3001`)
  - `api.yourdomain.com` -> `api-gateway` (`:4000`)

## 2. Deploy Steps on Contabo Server
```bash
git clone https://github.com/prink-patel/school_erp.git
cd school_erp
cp .env.example .env
# Edit .env with strong JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, MONGODB_ROOT_PASSWORD, and NEXT_PUBLIC_API_GATEWAY_URL=https://api.yourdomain.com/api/v1

# Start MongoDB Replica Set (rs0), Redis, and RabbitMQ
docker compose up -d mongodb mongodb-init redis rabbitmq

# Install, generate Prisma clients, push MongoDB schemas, and build
pnpm install
pnpm --filter @shivvilon/identity-service prisma:generate
pnpm --filter @shivvilon/tenant-school-service prisma:generate
pnpm --filter @shivvilon/admissions-student-service prisma:generate
pnpm --filter @shivvilon/academic-service prisma:generate
pnpm --filter @shivvilon/document-service prisma:generate
pnpm --filter @shivvilon/attendance-service prisma:generate
pnpm build
```

## 3. Quick Live Preview URL (Without Domain/Contabo Yet)
If you run locally with Docker + `pnpm dev`, you can expose instant HTTPS preview URLs using Cloudflare Tunnel (`cloudflared`):
```bash
cloudflared tunnel --url http://localhost:3000
cloudflared tunnel --url http://localhost:3001
```
