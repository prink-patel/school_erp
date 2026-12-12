# Local Development Setup (Phase 1)

## Prerequisites
- Node.js >= 20 LTS, `pnpm` >= 9
- Docker Desktop (MongoDB 7 Replica Set `rs0`, Redis 7, RabbitMQ 3.13, Nginx)
- Local file storage mounted to `./data/storage` (mirrors Contabo local persistent volume)

## Commands
```bash
pnpm install
docker compose up -d mongodb redis rabbitmq
pnpm db:push
pnpm dev
```
