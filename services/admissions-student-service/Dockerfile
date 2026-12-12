FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages ./packages
COPY services/admissions-student-service ./services/admissions-student-service

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm --filter @shivvilon/admissions-student-service prisma:generate
RUN pnpm --filter @shivvilon/admissions-student-service build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/services/admissions-student-service/dist ./dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/services/admissions-student-service/node_modules ./services/admissions-student-service/node_modules
USER node
EXPOSE 4003
CMD ["node", "dist/main.js"]
