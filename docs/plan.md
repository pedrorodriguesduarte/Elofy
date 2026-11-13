# Plano em fases

Regra: **uma fase por vez**. Uma fase só está pronta com `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm test:int` verdes.

| Fase  | Escopo                                                                               | Status                                  |
| ----- | ------------------------------------------------------------------------------------ | --------------------------------------- |
| **0** | Monorepo, infra local, CI, design system com a logo, docs de segurança               | ✅ Pronta                               |
| **1** | Cliente Riot + worker + banco + agregação para BR (Solo/Duo, elos em `INGEST_TIERS`) | ✅ Pronta (falta rodar com chave real)  |
| **2** | API + páginas de tier list e campeão                                                 | ✅ Pronta                               |
| **3** | Busca de invocador (Riot ID) e histórico                                             | ✅ Pronta                               |
| **4** | Calendário de campeonatos (adapter Leaguepedia)                                      | ✅ Pronta (confirmar o schema; ver #12) |
| **5** | Diferenciais, um por vez                                                             | ✅ Pronta                               |

## Fase 0 — Fundação ✅

- pnpm workspaces + Turborepo; TypeScript strict; ESLint + Prettier; husky + lint-staged.
- Docker Compose com Postgres, Redis, API, worker e web.
- CI: format, lint, typecheck, testes, teste de integração com Postgres, `pnpm audit`, Gitleaks, build.
- Design system com cores da logo e convenção desktop-first ([design-system.md](design-system.md)).

## Fase 1 — Dados ✅

Entregue:

- `@elofy/riot-client`: allowlist de hosts, limitador da chave (aplicação, todas as regiões) e por método, `Retry-After` em 429, backoff exponencial em 5xx/rede, timeout, schemas Zod tolerantes.
- `@elofy/db`: schema completo ([data-model.md](data-model.md)) e migrations `0000_init` a `0005_champion_positions` (`packages/db/drizzle/`).
- `apps/worker`: fila BullMQ com 6 jobs: `sync-ddragon`, `seed-players`, `player-matches`, `ingest-match`, `sync-esports`, `aggregate` (`apps/worker/src/jobs/handlers.ts`; ver [architecture.md](architecture.md#pipeline-de-ingestão)).
- Agregação por patch + plataforma + fila + elo + função + campeão, com Wilson e selo.
- Testes: unitários no worker e no cliente Riot, e integração com Postgres real (`pnpm test:int`: worker e backend). A contagem atual sai do próprio `pnpm test`; não fica fixa aqui.

Pendente para fechar a validação com dados reais:

- [ ] Rodar com uma `RIOT_API_KEY` válida e conferir os `TODO(riot-doc)` contra payloads reais.

## Fase 2 — API + tier list + campeão

- Rotas Fastify com Zod + OpenAPI: `GET /v1/tier-list`, `GET /v1/champions/:slug`, `GET /v1/meta/filters`.
- `/ready` da API checando Postgres e Redis; cache Redis por resposta.
- Next.js: tier list (tabela densa com coluna fixa) e página de campeão (SSR/ISR), filtros por região, elo, função e patch.
- Selo de confiança, tamanho da amostra e "atualizado em" visíveis em todo número.
- Playwright em 1440 / 768 / 390.

## Fase 3 — Invocador

- `account-v1` → `summoner-v4` → `league-v4 by-puuid` → `match-v5`, sob demanda, com cache e limite por IP.
- Histórico paginado: `count` de 1 a 20 e `start` de 0 a 200; botões "Partidas anteriores" e "Mais recentes". Médias, gap e plano usam só a primeira página. Sem "MMR oculto".

## Fase 4 — Calendário

- Adapter Leaguepedia Cargo ([ADR 0003](adr/0003-esports-source.md)), cache + fallback, `.ics` e link de assinatura.

## Fase 5 — Diferenciais

1. "Por quê?" nas recomendações · 2. Build adaptativa ao draft · 3. Selo em todo número · 4. Gap para o próximo elo · 5. Ficha de matchup exportável · 6. Foco BR · 7. Plano semanal.

## Próximos passos

- [ ] Rodar com `RIOT_API_KEY` real e resolver os `TODO(riot-doc)` / `TODO(leaguepedia-schema)`.
- [x] Limitador de rate limit em Redis (`packages/riot-client/src/redis-rate-limiter.ts`).
- [x] Testes E2E Playwright em 1440 / 768 / 390 no CI (`apps/frontend/e2e/`, `pnpm test:e2e`).
- [ ] Pedir chave de produção à Riot antes de publicar.
- [ ] Contas de usuário (lembretes por e-mail/push, plano semanal sincronizado).
