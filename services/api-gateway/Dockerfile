FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages ./packages
COPY services/api-gateway ./services/api-gateway

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @shivvilon/api-gateway build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/services/api-gateway/dist ./dist
COPY --from=base /app/node_modules ./node_modules
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
