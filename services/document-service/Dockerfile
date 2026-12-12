FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages ./packages
COPY services/document-service ./services/document-service

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @shivvilon/document-service prisma:generate
RUN pnpm --filter @shivvilon/document-service build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
VOLUME ["/var/lib/shivvilon/storage"]
COPY --from=base /app/services/document-service/dist ./dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/services/document-service/node_modules ./services/document-service/node_modules
USER node
EXPOSE 4005
CMD ["node", "dist/main.js"]
