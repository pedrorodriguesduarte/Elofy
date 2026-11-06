<p align="center">
  <img src="apps/frontend/public/brand/logo.jpg" alt="Elofy" width="520" />
</p>

<p align="center">
  <strong>Estatísticas e evolução para League of Legends, com foco no servidor BR.</strong><br />
  Tier list, builds, matchups, busca de invocador, gap para o próximo elo e calendário de campeonatos.<br />
  Todo número mostra a <strong>amostra</strong>, um <strong>selo de confiança</strong> e a <strong>hora da última atualização</strong>.
</p>

> Elofy is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

---

## Sumário

1. [O que o Elofy faz](#o-que-o-elofy-faz)
2. [Comece agora (dados reais)](#comece-agora-dados-reais)
3. [Estrutura de pastas](#estrutura-de-pastas)
4. [Arquitetura](#arquitetura)
5. [Como os dados são calculados](#como-os-dados-são-calculados)
6. [API](#api)
7. [Comandos](#comandos)
8. [Variáveis de ambiente](#variáveis-de-ambiente)
9. [Testes e qualidade](#testes-e-qualidade)
10. [Segurança e privacidade](#segurança-e-privacidade)
11. [Status das fases](#status-das-fases)
12. [Limitações conhecidas](#limitações-conhecidas)
13. [Documentação](#documentação)

---

## O que o Elofy faz

| Página                                         | O que mostra                                                                                                                                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Início**                                     | Busca por Riot ID e destaques do meta por função.                                                                                                                                                              |
| **Tier list** (`/tier-list`)                   | Campeões por elo, função, patch e fila, com nota S–D, vitória (com intervalo de 95%), escolha, banimento, partidas e selo de confiança. Tabela ordenável, com primeira coluna fixa no celular.                 |
| **Campeões** (`/champions`)                    | Grade com busca que ignora acentos e apóstrofos ("kaisa" encontra "Kai'Sa").                                                                                                                                   |
| **Campeão** (`/champions/Ahri`)                | Runa principal, páginas de runas, feitiços, itens iniciais, build principal, itens, ordem de habilidades, melhores e piores matchups e um gráfico comparando os elos. Cada recomendação tem um **"Por quê?"**. |
| **Ficha de matchup** (`/champions/Ahri/sheet`) | Resumo para consultar na seleção de campeões. Exporta em **PDF** (imprimir) ou **PNG**.                                                                                                                        |
| **Draft** (`/draft`)                           | **Build adaptativa**: você informa os 10 campeões e os itens são reordenados conforme o dano físico/mágico, os tanques, os assassinos, a cura e o controle do time inimigo.                                    |
| **Invocador** (`/summoner`)                    | Perfil, ranques, histórico, médias, **gap para o próximo elo** e **plano semanal** com metas checadas nas próximas partidas.                                                                                   |
| **Calendário** (`/calendar`)                   | CBLOL, LCK, LPL, LEC, LCS, MSI e Worlds em lista, semana ou mês, no seu fuso. Filtros por liga e time, **.ics** e link de assinatura com lembrete.                                                             |

Idiomas: **português (padrão)**, inglês e espanhol. Layout desktop-first, adaptado para tablet e celular.

---

## Comece agora (dados reais)

Tudo vem de fontes oficiais/reais. **Nada é simulado.**

| Dado                                                                                             | Fonte                                        |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| Campeões (retrato, splash art, skins, habilidades, lore, dicas), itens, runas, feitiços, patches | **Data Dragon** (CDN oficial da Riot)        |
| Partidas, elos, histórico de invocador                                                           | **API oficial da Riot** (sua `RIOT_API_KEY`) |
| Calendário de campeonatos                                                                        | **Leaguepedia** (CC BY-SA)                   |

Pré-requisitos: **Node 22+**, **pnpm 10**, **Docker**.

```bash
git clone https://github.com/pedrorodriguesduarte/Elofy.git
cd Elofy
cp .env.example .env            # coloque sua RIOT_API_KEY aqui (guia: docs/riot-api-key.md)
pnpm install

docker compose up -d postgres redis

pnpm sync:static                # Data Dragon: todos os campeões, itens, runas, feitiços e patches (~1–2 min)
pnpm sync:esports               # calendário real (CBLOL, LCK, LPL, LEC, LCS, MSI, Worlds)
pnpm sync:roles                 # rotas de cada campeão (reserva até chegarem partidas da Riot)

pnpm dev                        # site :3000 · API :4000 · worker :4001
```

> **Já tem um PostgreSQL na porta 5432?** (comum no Windows) Defina `POSTGRES_PORT=5433` no `.env` e use a mesma porta em `DATABASE_URL` e `TEST_DATABASE_URL`. O Postgres e o Redis do Docker só escutam em `127.0.0.1`.

Abra **http://localhost:3000**.

- Sem rodar nada além do `sync:static`, já funcionam: **campeões** (todos, com habilidades e skins), **itens**, **runas**, **feitiços**, **draft** e os **patches reais** nos filtros.
- Com a `RIOT_API_KEY`, o worker coleta partidas (padrão: Ouro IV, Solo/Duo, BR1) e agrega a cada 30 min. Aí aparecem **tier list, builds, matchups e gap para o próximo elo**. A **busca de invocador** funciona na hora.
- O worker também ressincroniza o Data Dragon e o calendário sozinho a cada 6 h.

| Endereço                     | O quê                                    |
| ---------------------------- | ---------------------------------------- |
| http://localhost:3000        | Site                                     |
| http://localhost:4000/docs   | Documentação interativa da API (Swagger) |
| http://localhost:4000/health | Saúde da API                             |
| http://localhost:4001/ready  | Saúde do worker (Postgres + Redis)       |

Tudo em containers: `docker compose up --build` (o worker aplica as migrations e sincroniza tudo ao subir).

**Chave de produção:** a chave de desenvolvimento expira a cada 24 h e não serve para site público. Para publicar, peça uma chave de produção no [portal da Riot](https://developer.riotgames.com).

---

## Estrutura de pastas

Monorepo **pnpm + Turborepo**. Frontend, backend e worker são **separados**: cada um tem build, dependências e deploy próprios, e só conversam por API tipada (ou pelo banco/fila, no caso do worker).

```text
Elofy/
├── apps/
│   ├── frontend/                 Next.js 16 (App Router) · React 19 · Tailwind 4 · next-intl
│   │   ├── messages/             textos pt-BR, en, es
│   │   └── src/
│   │       ├── app/[locale]/     páginas: tier-list, champions, summoner, draft, calendar
│   │       ├── app/api/          ficha PNG e proxy do .ics
│   │       ├── components/       ui, stats, champion, summoner, calendar, filters, layout
│   │       ├── lib/              api, formatação, calendário, plano semanal, "Por quê?"
│   │       └── proxy.ts          idioma + CSP com nonce por requisição
│   │
│   ├── backend/                  API REST · Fastify 5 · Zod · OpenAPI
│   │   └── src/
│   │       ├── modules/          health, meta, tier-list, champions, summoner, draft, esports
│   │       ├── plugins/          erros padronizados, Swagger
│   │       ├── lib/              cache Redis, dependências, cliente Riot
│   │       └── integration/      testes contra Postgres real
│   │
│   └── worker/                   ingestão e agregação · BullMQ
│       └── src/
│           ├── pipeline/         lógica pura: normalizar, timeline, agregar
│           ├── jobs/             jobs da fila e agendamentos
│           ├── repositories/     acesso ao banco
│           └── cli/              comandos sync:static e sync:esports
│
├── packages/
│   ├── shared/                   contratos Zod da API, Wilson + selo, nota da tier list, constantes
│   ├── db/                       schema Drizzle + migrations SQL
│   ├── riot-client/              HTTP Riot (rate limit, Retry-After, allowlist) + Data Dragon
│   ├── esports/                  fonte do calendário (Leaguepedia) + gerador .ics
│   ├── api-client/               cliente tipado usado pelo frontend
│   └── config/                   tsconfig, ESLint, Prettier
│
├── infra/docker/                 Dockerfiles (não-root) e docker-compose
├── docs/                         plano, arquitetura, dados, design, segurança, runbook, ADRs
├── .github/                      CI e Dependabot
└── .env.example                  todas as variáveis, sem segredos
```

---

## Arquitetura

```mermaid
flowchart LR
  subgraph browser [Navegador]
    Web["frontend<br/>Next.js"]
  end
  subgraph server [Servidor]
    API["backend<br/>Fastify + Zod"]
    Worker["worker<br/>BullMQ"]
  end
  subgraph data [Dados]
    PG[("PostgreSQL")]
    Redis[("Redis<br/>fila + cache")]
  end
  subgraph ext [Fontes]
    Riot["API Riot<br/>chave só no servidor"]
    DD["Data Dragon"]
    LP["Leaguepedia<br/>calendário"]
  end
  Web -->|HTTPS, cliente tipado| API
  API --> PG
  API --> Redis
  API -->|busca de invocador| Riot
  Worker --> Redis
  Worker --> PG
  Worker --> Riot
  Worker --> DD
  Worker --> LP
```

- A API **não calcula estatística em tempo real**: ela lê tabelas que o worker já deixou prontas.
- A busca de invocador é a única chamada sob demanda à Riot, com cache e limite por IP.
- Partidas já terminadas ficam 7 dias em cache, e o histórico 2 minutos.

### Pipeline do worker

```mermaid
flowchart TD
  S1["seed-players<br/>league-v4 · BR1"] --> S2["player-matches<br/>match-v5 ids · AMERICAS"]
  S2 -->|só partidas novas| S3["ingest-match<br/>detalhe + timeline"]
  S3 --> RAW[("matches · participants · match_bans")]
  A["aggregate · 30 min"] --> RAW
  A --> STATS[("champion_stats · build_option_stats · matchup_stats")]
  D["sync-ddragon · 6 h"] --> CAT[("champions · static_assets")]
  E["sync-esports · 6 h"] --> ESP[("esports_matches")]
```

- **Rate limit:** limite por host e por método. Quando a Riot responde 429, o worker espera o tempo de `Retry-After`. Em falhas 5xx, tenta de novo com backoff exponencial.
- **Idempotência:** cada partida é gravada uma vez só, identificada pelo `matchId` (`ON CONFLICT DO NOTHING`).
- **Agregação atômica:** a partição é apagada e regravada numa única transação, então ninguém lê um estado pela metade.

Mais detalhes em [docs/architecture.md](docs/architecture.md).

---

## Como os dados são calculados

| Conceito                   | Regra                                                                                                                                                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Grão**                   | patch + região + fila + elo + função + campeão                                                                                                                                                                                                                                    |
| **Elo da partida**         | Elo do jogador que trouxe a partida (a Riot não informa o elo por partida).                                                                                                                                                                                                       |
| **Remake**                 | Rendição antecipada ou menos de 5 minutos. Fica fora das estatísticas.                                                                                                                                                                                                            |
| **Intervalo de confiança** | Wilson, 95%, sobre a taxa de vitória.                                                                                                                                                                                                                                             |
| **Selo**                   | **baixa**: n < 30 ou intervalo > 15 p.p. · **média**: n ≥ 30 e intervalo ≤ 15 p.p. · **alta**: n ≥ 200 e intervalo ≤ 6 p.p.                                                                                                                                                       |
| **Nota S–D**               | Ordenação pelo limite inferior de Wilson dentro da função. S = top 10%, A = 20%, B = 40%, C = 20%, D = restante. Menos de 20 jogos ou menos de 0,5% de escolha = "?".                                                                                                             |
| **Por quê?**               | Compara a opção com a média do campeão: popular, nicho, acima ou abaixo (±2 p.p.) e amostra pequena.                                                                                                                                                                              |
| **Build adaptativa**       | Base = limite inferior de Wilson + popularidade. Bônus: resistência mágica contra time mágico (≥ 60%), armadura contra time físico, penetração contra 2+ tanques, vida contra 2+ assassinos, feridas graves contra 2+ campeões que curam, tenacidade contra 3+ com controle duro. |
| **Gap para o próximo elo** | Suas médias (CS/min, visão/min, mortes, participação em abates, dano/min) comparadas às do seu elo e do elo acima, na mesma função, nos últimos 30 dias.                                                                                                                          |
| **Plano semanal**          | Até 3 metas nas maiores distâncias. A meta fica na metade do caminho até o elo acima. O plano é salvo **só no seu navegador**.                                                                                                                                                    |

O Elofy **não mostra MMR oculto**: a Riot não expõe esse valor.

---

## API

Documentação interativa em **`/docs`** (Swagger, gerado a partir dos schemas Zod).

| Método | Rota                       | Descrição                                                                           |
| ------ | -------------------------- | ----------------------------------------------------------------------------------- |
| GET    | `/health`, `/ready`        | Saúde do serviço (o `/ready` checa Postgres e Redis)                                |
| GET    | `/v1/meta/filters`         | Partições disponíveis, patch mais recente, versão do Data Dragon                    |
| GET    | `/v1/tier-list`            | `platform, queue, tier, role, patch, locale`                                        |
| GET    | `/v1/champions`            | Lista de campeões no idioma                                                         |
| GET    | `/v1/champions/:slug`      | Resumo, builds, matchups, comparação entre elos                                     |
| GET    | `/v1/draft`                | `champion, role, allies, enemies` → itens reordenados                               |
| GET    | `/v1/summoner`             | `riotId=Nome#TAG, platform, count, start` → perfil, histórico paginado, médias, gap |
| GET    | `/v1/esports/matches`      | `from, to, league, team`                                                            |
| GET    | `/v1/esports/calendar.ics` | Calendário assinável com lembrete                                                   |

Erros sempre no formato `{ "error": "...", "message": "...", "details"?: [...] }`.

---

## Comandos

| Comando                                      | O quê                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `pnpm dev`                                   | Frontend, API e worker em modo watch                                             |
| `pnpm build`                                 | Build dos três apps                                                              |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | Verificações de qualidade                                                        |
| `pnpm test:int`                              | Integração com Postgres real (banco `elofy_test`; ver `docs/runbook.md`)         |
| `pnpm test:e2e`                              | Playwright em 1440/768/390 contra o build (`pnpm build` antes; usa `elofy_test`) |
| `pnpm sync:static`                           | Data Dragon: campeões, habilidades, skins, itens, runas, feitiços, patches       |
| `pnpm sync:esports`                          | Calendário de campeonatos (Leaguepedia)                                          |
| `pnpm db:generate` · `pnpm db:migrate`       | Migrations Drizzle                                                               |
| `pnpm format`                                | Prettier                                                                         |
| `pnpm audit:deps`                            | Falha com vulnerabilidade alta                                                   |
| `docker compose up --build`                  | Tudo em containers                                                               |

---

## Variáveis de ambiente

Todas estão em [.env.example](.env.example) e são validadas com Zod quando cada processo sobe (o processo não sobe com valor inválido).

| Variável                                            | App         | Padrão                                          | Para quê                           |
| --------------------------------------------------- | ----------- | ----------------------------------------------- | ---------------------------------- |
| `DATABASE_URL`                                      | API, worker | —                                               | Postgres                           |
| `REDIS_URL`                                         | API, worker | —                                               | Fila e cache                       |
| `RIOT_API_KEY`                                      | API, worker | vazio                                           | Chave da Riot (**só no servidor**) |
| `RIOT_PLATFORM`                                     | worker      | `BR1`                                           | Região da coleta                   |
| `RIOT_APP_RATE_LIMIT`                               | API, worker | `20:1,100:120`                                  | Limite da chave (max:segundos)     |
| `INGEST_QUEUE` / `INGEST_TIERS` / `INGEST_DIVISION` | worker      | Solo/Duo · Prata, Ouro, Platina, Esmeralda · IV | O que coletar                      |
| `INGEST_PLAYER_CAP` / `INGEST_MATCHES_PER_PLAYER`   | worker      | 20 / 20                                         | Tamanho da coleta                  |
| `INGEST_FETCH_TIMELINE`                             | worker      | `false`                                         | Ordem de skills/compra             |
| `INGEST_EVERY_MINUTES` / `AGGREGATE_EVERY_MINUTES`  | worker      | 60 / 30                                         | Agendamentos                       |
| `RUN_MIGRATIONS`                                    | worker      | `false`                                         | Aplica migrations ao subir         |
| `ESPORTS_USER_AGENT`                                | worker      | —                                               | Identificação na Leaguepedia       |
| `API_PORT` / `CORS_ORIGINS`                         | API         | 4000 / `http://localhost:3000`                  | Porta e origens permitidas         |
| `RATE_LIMIT_PER_MINUTE` / `CACHE_TTL_SECONDS`       | API         | 120 / 300                                       | Proteção e cache                   |
| `ENABLE_DOCS`                                       | API         | ligado fora de produção                         | Swagger                            |
| `API_INTERNAL_URL`                                  | frontend    | `http://localhost:4000`                         | API vista pelo servidor Next       |
| `NEXT_PUBLIC_SITE_URL`                              | frontend    | `http://localhost:3000`                         | URLs absolutas (SEO)               |

---

## Testes e qualidade

- **Unitários (Vitest):** agregação, Wilson/selo, nota da tier list, rate limiter, retry/429, normalização de partidas, "Por quê?", build adaptativa, gap, plano semanal, calendário/fusos, .ics, validação de Riot ID, cliente da API.
- **Integração com Postgres real:** pipeline completo do worker (com idempotência), todas as rotas da API, SQL das médias por elo e sincronização do calendário com fallback.
- **Rota de invocador** testada com uma "Riot falsa", que confere os hosts certos (`americas` e `br1`).
- **CI (GitHub Actions):** Prettier, lint, typecheck, testes, integração com Postgres, `pnpm audit`, Gitleaks (vazamento de segredos) e build.
- TypeScript strict, ESLint, Prettier, husky + lint-staged.

---

## Segurança e privacidade

- Chave da Riot só em variável de ambiente do servidor. O navegador nunca fala com a Riot.
- Zod em toda entrada, SQL parametrizado (Drizzle) e allowlist de hosts da Riot (proteção contra SSRF).
- Headers de segurança: CSP com **nonce por requisição** no site e `default-src 'none'` na API, HSTS, `nosniff`, Referrer-Policy e CORS com allowlist.
- Rate limit por IP (mais rígido na busca de invocador), limite de payload e timeouts.
- PUUID mascarado nos logs. Páginas de invocador não são indexadas e o plano semanal fica só no navegador (LGPD).
- Containers sem root e sem segredos na imagem. Dependabot ativo.

Checklist completo (OWASP/ASVS) em [docs/security.md](docs/security.md).

---

## Status das fases

| Fase | Escopo                                                                  | Status                                 |
| ---- | ----------------------------------------------------------------------- | -------------------------------------- |
| 0    | Monorepo, infra, CI, design system                                      | ✅                                     |
| 1    | Cliente Riot, worker, banco, agregação                                  | ✅ (validar com chave real)            |
| 2    | API, tier list, página de campeão                                       | ✅                                     |
| 3    | Busca de invocador e histórico                                          | ✅                                     |
| 4    | Calendário de campeonatos                                               | ✅ (confirmar o schema da Leaguepedia) |
| 5    | Diferenciais: Por quê?, draft, selo, gap, ficha, foco BR, plano semanal | ✅                                     |

Próximos passos em [docs/plan.md](docs/plan.md).

---

## Limitações conhecidas

- **Itens a conferir com dados reais** estão marcados no código como `TODO(riot-doc)` e `TODO(leaguepedia-schema)`. Exemplos: os valores de `teamPosition` e os campos da tabela `MatchSchedule`.
- **Elo por partida** é o do jogador que trouxe a partida.
- **Build adaptativa:** dano pelas notas de ataque/magia do Data Dragon. Cura e controle duro vêm do texto das habilidades em inglês (o mesmo para qualquer idioma da página); desaceleração não conta. Feridas graves pelo texto completo do item ("Wounds") e tenacidade pela tag `Tenacity`. É leitura de texto: um campeão pode ficar de fora se a Riot usar outra palavra. A posição do item na ordem de compra ainda não entra (ADR 0007).
- **Lembretes** do calendário saem pelo arquivo .ics. E-mail e push exigem conta de usuário.
- **Limite da Riot** fica no Redis: várias réplicas do worker e a API dividem a mesma cota da chave.

---

## Documentação

| Documento                                      | Conteúdo                                     |
| ---------------------------------------------- | -------------------------------------------- |
| [docs/plan.md](docs/plan.md)                   | Fases e próximos passos                      |
| [docs/architecture.md](docs/architecture.md)   | Componentes, pipeline, endpoints Riot, TODOs |
| [docs/data-model.md](docs/data-model.md)       | Tabelas e regras de cálculo                  |
| [docs/design-system.md](docs/design-system.md) | Cores da logo e convenção desktop-first      |
| [docs/security.md](docs/security.md)           | OWASP/ASVS e LGPD                            |
| [docs/runbook.md](docs/runbook.md)             | Operação e incidentes                        |
| [docs/adr/](docs/adr/)                         | Decisões de arquitetura                      |
