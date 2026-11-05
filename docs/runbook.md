# Runbook

## Subir tudo com Docker

```bash
cp .env.example .env          # preencha RIOT_API_KEY só aqui
docker compose up --build
```

O worker aplica as migrations ao subir (`RUN_MIGRATIONS=true`).

## Desenvolvimento local

```bash
docker compose up -d postgres redis
pnpm install
pnpm dev                      # frontend :3000, API :4000, worker :4001
```

## Verificações

| O quê                 | Comando                                                                                 |
| --------------------- | --------------------------------------------------------------------------------------- |
| Qualidade             | `pnpm lint && pnpm typecheck && pnpm test`                                              |
| Integração (Postgres) | `docker compose exec postgres createdb -U elofy elofy_test` (uma vez) e `pnpm test:int` |
| Saúde                 | `curl localhost:4000/health`, `curl localhost:4001/ready`                               |
| Dados frescos         | `select * from data_freshness order by updated_at desc;`                                |

**Atenção aos testes de integração:** eles executam `drop schema public cascade` no banco de `TEST_DATABASE_URL` (padrão: `postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy_test`). Por segurança, o `vitest.int.config.ts` de cada app **recusa** uma URL cujo banco não termine em `_test`. Funciona igual no Windows, no macOS e no Linux. Se você tem outro PostgreSQL na porta 5432, defina `TEST_DATABASE_URL` com a porta do container do Elofy.

## Sem chave Riot

O worker sobe, sincroniza Data Dragon e agrega o que já existe. A coleta (`seed-players`) só é agendada com `RIOT_API_KEY`.

A chave de desenvolvimento **expira a cada 24 h**: gere outra no portal e reinicie o worker.

## Incidentes

| Sintoma                            | Ação                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| Muitos `riot: limite/retry` no log | Baixar `INGEST_PLAYER_CAP` / `WORKER_CONCURRENCY`; conferir `RIOT_APP_RATE_LIMIT` |
| Jobs falhando com HTTP 401/403     | Chave expirada ou revogada: trocar no `.env` e reiniciar                          |
| `/ready` 503                       | Ver `checks` na resposta (redis/database)                                         |
| Dados velhos na UI                 | Ver `data_freshness`; checar se o job `aggregate` está rodando                    |
| Chave vazada                       | Revogar no portal, trocar, reiniciar; nunca commitar `.env`                       |

## Produção

Não publicar com development key. Registrar o produto no Developer Portal e manter o aviso legal no rodapé. Rodar **uma réplica** do worker até haver limitador em Redis.
