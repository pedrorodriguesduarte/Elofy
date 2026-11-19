# Arquitetura

Monorepo pnpm + Turborepo. Três apps independentes que só conversam por API tipada (web ↔ API) ou pelo banco/fila (worker).

```mermaid
flowchart LR
  subgraph browser [Navegador]
    Web["apps/frontend<br/>Next.js"]
  end
  subgraph server [Servidor]
    API["apps/backend<br/>Fastify + Zod"]
    Worker["apps/worker<br/>BullMQ"]
  end
  subgraph data [Dados]
    PG[("PostgreSQL")]
    Redis[("Redis<br/>fila + cache")]
  end
  subgraph ext [Fontes oficiais]
    Riot["API Riot<br/>chave só no servidor"]
    DD["Data Dragon"]
  end
  Web -->|HTTPS| API
  API --> PG
  API --> Redis
  Worker --> Redis
  Worker --> PG
  Worker --> Riot
  Worker --> DD
```

A API **não** calcula estatística em tempo real: lê as tabelas que o worker grava.

## Pacotes

| Pacote                 | Papel                                                                    |
| ---------------------- | ------------------------------------------------------------------------ |
| `packages/shared`      | Constantes Riot, schemas Zod, Wilson + selo, tokens de design            |
| `packages/db`          | Schema Drizzle, migrations, `createDb`, `migrateDatabase`                |
| `packages/riot-client` | HTTP Riot (rate limit, retry, allowlist), endpoints tipados, Data Dragon |
| `packages/api-client`  | Cliente tipado da API para o frontend                                    |
| `packages/config`      | tsconfig, ESLint, Prettier                                               |

Pacotes internos são consumidos **direto do código-fonte TypeScript** (sem build próprio). Só os apps geram build: `tsup` embute os pacotes no bundle do backend/worker e o Next os transpila. Ver [ADR 0006](adr/0006-typescript-6-source-packages.md).

## Pipeline de ingestão

Uma fila BullMQ (`elofy-ingest`). Cada job é idempotente.

```mermaid
flowchart TD
  S1["seed-players<br/>league-v4 em BR1"] -->|1 job por jogador| S2["player-matches<br/>match-v5 ids em AMERICAS"]
  S2 -->|só partidas novas<br/>jobId = match:ID| S3["ingest-match<br/>detalhe + timeline opcional"]
  S3 --> DB[("matches · participants · match_bans")]
  A["aggregate<br/>a cada 30 min"] --> DB
  A --> R[("champion_stats · build_option_stats · matchup_stats")]
  D["sync-ddragon<br/>a cada 6 h"] --> C[("champions")]
```

| Job              | Agenda                    | O que faz                                                                                      |
| ---------------- | ------------------------- | ---------------------------------------------------------------------------------------------- |
| `sync-ddragon`   | 6 h                       | Última versão + campeões em pt_BR, en_US, es_ES                                                |
| `seed-players`   | `INGEST_EVERY_MINUTES`    | Jogadores do elo/divisão configurado; snapshot de liga                                         |
| `player-matches` | por jogador               | IDs ranqueados (`queue=420`); enfileira só os que não estão no banco                           |
| `ingest-match`   | por partida               | Baixa, normaliza e grava em transação (`ON CONFLICT DO NOTHING`)                               |
| `aggregate`      | `AGGREGATE_EVERY_MINUTES` | Reagrega a janela de patches (`RECENT_PATCHES`, padrão 3) e apaga as estatísticas de fora dela |

Agregação, `sync-ddragon`, `sync-esports` e `sync-pro-games` rodam na fila `elofy-maintenance` (um worker); a coleta (`seed-players`, `player-matches`, `ingest-match`) roda na `elofy-ingest`. Assim a agregação não fica atrás da coleta.

Código: `apps/worker/src/jobs/handlers.ts`. Lógica pura (testada sem banco): `apps/worker/src/pipeline/`.

### Rate limit e erros

- Limite de **aplicação** por host de roteamento, ou seja, por região (`RIOT_APP_RATE_LIMIT`, padrão `20:1,100:120`), e de **método** por host + endpoint. Fonte: "App rate limits are enforced per region" (developer.riotgames.com/docs/portal, 2026-11-19; #105).
- 429: pausa o escopo pelo `Retry-After` (segundos). Sem o header (limite de serviço): backoff exponencial.
- 5xx / rede: backoff exponencial com jitter (até 4 tentativas). 404 → `null`. 400/401/403 → erro não repetível (job falha sem retry).
- O limitador fica no Redis (`RedisRiotRateLimiter`, script Lua atômico): réplicas do worker e a API dividem a mesma cota da chave. Sem Redis, a API usa um limitador em memória.

### Regras de dados

- **Elo da partida** = elo do jogador semente que a trouxe (a Riot não expõe elo por partida). A primeira ingestão vence.
- **Patch** = dois primeiros números de `gameVersion`.
- **Remake** = algum participante com `gameEndedInEarlySurrender` ou duração < 300 s. Fica fora das estatísticas.
- **Função** = `teamPosition`; valor fora de TOP/JUNGLE/MIDDLE/BOTTOM/UTILITY → sem função (fora das linhas por função).
- **Pick rate** = jogos do campeão na função ÷ partidas da partição. **Ban rate** = partidas com o campeão banido ÷ partidas.

## Riot — endpoints usados

| Uso                   | Host                          | Método                                                                       |
| --------------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| Riot ID → PUUID       | `americas`                    | `GET /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}`              |
| Invocador             | `br1`                         | `GET /lol/summoner/v4/summoners/by-puuid/{puuid}`                            |
| Elo do jogador        | `br1`                         | `GET /lol/league/v4/entries/by-puuid/{puuid}`                                |
| Jogadores por divisão | `br1`                         | `GET /lol/league/v4/entries/{queue}/{tier}/{division}?page=`                 |
| Apex                  | `br1`                         | `GET /lol/league/v4/{challenger,grandmaster,master}leagues/by-queue/{queue}` |
| IDs de partidas       | `americas`                    | `GET /lol/match/v5/matches/by-puuid/{puuid}/ids`                             |
| Partida / timeline    | `americas`                    | `GET /lol/match/v5/matches/{id}` e `/timeline`                               |
| Estático              | `ddragon.leagueoflegends.com` | `/api/versions.json`, `/cdn/{v}/data/{locale}/champion.json`                 |

Confirmado em fonte oficial: `queueId` 420 (Solo/Duo) e 440 (Flex) em `queues.json`; `Retry-After` e `X-Rate-Limit-Type` na página de rate limit do portal.

## TODOs contra a documentação oficial

Marcados no código como `TODO(riot-doc)`. Não inventamos — conferir com payload real:

1. Valores de `teamPosition` (a referência tipa só como `string`).
2. Unidade de `gameDuration` (s vs. ms) — tratada pela presença de `gameEndTimestamp`.
3. Tipos de evento da timeline (`SKILL_LEVEL_UP`, `ITEM_PURCHASED`; `ITEM_UNDO`/`ITEM_SOLD` ainda ignorados).
4. Headers `X-App-Rate-Limit` / `X-Method-Rate-Limit`: usados se vierem; senão vale o env.
5. Tamanho de página de `league-v4 entries`.
6. Cluster regional de `ME1`.
7. Schema Cargo da Leaguepedia (Fase 4).

**Chave de produção aprovada** é necessária para site público, ingestão de vários elos e RSO. Não prometemos "MMR oculto".

## Observabilidade

- Logs pino estruturados; `RIOT_API_KEY` e `puuid` redigidos; PUUID mascarado (`maskPuuid`) quando logado.
- `/health` (processo vivo) e `/ready` (Postgres + Redis) no worker, 503 quando algo cai.
- `data_freshness` guarda a última agregação por partição (`stats:BR1:420:GOLD:16.21`).
