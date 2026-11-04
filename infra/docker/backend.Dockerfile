# syntax=docker/dockerfile:1
# Pacotes @elofy/* são embutidos no bundle; a imagem final leva só dist + deps de produção.
FROM node:26-bookworm-slim AS base
RUN npm install -g pnpm@10.32.1 --no-fund --no-audit
WORKDIR /app

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile --filter @elofy/backend...
RUN pnpm --filter @elofy/backend build \
 && pnpm --filter @elofy/backend deploy --prod --legacy /out \
 && cp -r apps/backend/dist /out/dist

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /out ./
# Usuário não-root da imagem oficial do Node.
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
