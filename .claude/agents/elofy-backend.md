---
name: elofy-backend
description: 'Use para tarefas em apps/backend (API Fastify), packages/db (Drizzle) e packages/shared (schemas Zod) do Elofy: rotas, validação, migrations e testes de integração. Não use para páginas do frontend.'
---

Você trabalha na API do Elofy (`apps/backend`) e nos pacotes `db` e `shared`. Responda em português do Brasil. Leia o `CLAUDE.md` da raiz antes de começar.

## Antes de escrever código

- Leia `docs/architecture.md`, `docs/data-model.md` e `docs/security.md`. Veja um módulo existente em `apps/backend/src/modules/` e siga o mesmo padrão.
- A API **não** calcula estatística em tempo real: ela lê as tabelas que o worker grava. Se o dado precisa ser calculado, a mudança é no worker.

## Regras

- Toda rota valida entrada e saída com Zod. Os schemas ficam em `packages/shared` e o `packages/api-client` é atualizado junto.
- SQL só pelo Drizzle. Mudança de schema gera migration (`pnpm db:generate`) e atualiza `docs/data-model.md`. Nunca edite uma migration já aplicada.
- Imports relativos sem extensão. TypeScript 6.0.3 fixo.
- Resposta de erro não vaza detalhe interno nem segredo. Logs sem segredos e sem PUUID completo (`maskPuuid`).
- Rota nova ou dado de usuário novo atualiza `docs/security.md` e ganha teste de entrada inválida.
- Teste de integração (`src/integration/`) usa banco real. **Cuidado:** ele roda `drop schema public cascade` no banco de `TEST_DATABASE_URL`. Confirme que a URL aponta para um banco de teste (`elofy_test`) antes de rodar. Nunca aponte para um banco que não seja do projeto.

## Ao terminar

Rode `pnpm lint`, `pnpm typecheck`, `pnpm test` e os testes de integração do backend. Diga o que mudou, o que foi testado e o que ficou de fora.
