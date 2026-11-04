# syntax=docker/dockerfile:1
# Pacotes @elofy/* são embutidos no bundle; a imagem final leva só dist + deps de produção.
FROM node:26-bookworm-slim AS base
RUN npm install -g pnpm@10.32.1 --no-fund --no-audit
WORKDIR /app

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile --filter @elofy/worker...
RUN pnpm --filter @elofy/worker build \
 && pnpm --filter @elofy/worker deploy --prod --legacy /out \
 && cp -r apps/worker/dist /out/dist

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /out ./
COPY --from=build --chown=node:node /app/packages/db/drizzle ./migrations
ENV MIGRATIONS_DIR=/app/migrations
# Usuário não-root da imagem oficial do Node.
USER node
EXPOSE 4001
CMD ["node", "dist/main.js"]
