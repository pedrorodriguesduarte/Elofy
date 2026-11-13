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
| Métricas e alertas    | `curl localhost:4001/metrics` (ver "Observabilidade")                                   |

**Atenção aos testes de integração:** eles executam `drop schema public cascade` no banco de `TEST_DATABASE_URL` (padrão: `postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy_test`). Por segurança, o `vitest.int.config.ts` de cada app **recusa** uma URL cujo banco não termine em `_test`. Funciona igual no Windows, no macOS e no Linux. Se você tem outro PostgreSQL na porta 5432, defina `TEST_DATABASE_URL` com a porta do container do Elofy.

## Calendário (Leaguepedia): erro `ratelimited`

O `pnpm sync:esports` consulta a Cargo API anônima da Leaguepedia. Quando ela responde `ratelimited`, **a agenda já salva é mantida** (o sync só grava depois que a busca inteira dá certo, e nada é apagado). O job do worker tenta de novo; o CLI tenta 5 vezes, esperando 30, 60, 90 e 120 s.

**Estado em 2026-11-05:** até uma consulta de 1 linha, sem carga anterior, voltou `ratelimited` (HTTP 200, sem cabeçalho `Retry-After`). Reduzir a janela de datas ou o número de páginas não resolve esse caso. Não se sabe se o bloqueio é do IP ou da identidade anônima; a causa não foi confirmada.

Diagnóstico, uma consulta de cada vez (não repita em laço):

```bash
UA="ElofyCalendarBot/1.0 (+https://github.com/pedrorodriguesduarte/Elofy)"

# 1) Consulta mínima: se voltar {"error":{"code":"ratelimited"...}}, o limite está ativo.
curl -s -A "$UA" "https://lol.fandom.com/api.php?action=cargoquery&format=json&tables=MatchSchedule&fields=MatchId&limit=1"

# 2) Estrutura da tabela (não sofreu o mesmo limite): confere os campos que o adapter pede.
curl -s -A "$UA" "https://lol.fandom.com/api.php?action=cargofields&format=json&table=MatchSchedule"
```

Os 10 campos de `LEAGUEPEDIA_FIELDS` (`packages/esports/src/leaguepedia.ts`) foram conferidos contra a segunda consulta em 2026-11-05. Os padrões de OverviewPage por liga (`packages/shared/src/constants/esports.ts`) seguem sem confirmação, porque dependem de dados reais.

Caminhos possíveis quando o limite persiste (nenhum implementado): esperar e tentar de novo mais tarde; rodar de outra rede; login por bot password (`Special:BotPasswords`, usuário `Conta@nome-do-bot`), que é o que as ferramentas da comunidade fazem e exigiria um segredo novo (atualizar `docs/security.md`). Os limites de uma conta logada não foram verificados.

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

## Observabilidade (#56)

O worker mede a cada 60 s e expõe `GET localhost:4001/metrics` (somente leitura):

- partidas coletadas por região e hora (últimas 24 h) e a data da última partida gravada;
- respostas 429 e falhas 401/403 da Riot desde que o processo subiu (zeram ao reiniciar);
- tamanho da fila do BullMQ e idade da última agregação;
- a lista de alertas ativos.

Só a mudança de estado de um alerta vai para o log do pino (`error` se crítico, `warn` se aviso, `info` ao resolver).

| Alerta               | Gravidade | Quando                                                                | Ação                                              |
| -------------------- | --------- | --------------------------------------------------------------------- | ------------------------------------------------- |
| `collection_stalled` | crítico   | com chave, sem partida nova há `ALERT_STALL_HOURS` (padrão 3 h)       | ver `riot_key_rejected`, fila e cota              |
| `riot_key_rejected`  | crítico   | 401/403 nos últimos 30 min                                            | trocar a chave no `.env` e reiniciar              |
| `queue_growing`      | aviso     | 6 amostras seguidas sem recuo, terminando acima de 200 jobs esperando | baixar `INGEST_PLAYER_CAP` / `WORKER_CONCURRENCY` |
| `aggregation_stale`  | aviso     | última agregação mais velha que 3 vezes `AGGREGATE_EVERY_MINUTES`     | ver o job `aggregate` e `data_freshness`          |

Os limites (3 h, 200 jobs, 30 min) são estimativas: calibrar com a coleta real. Hoje o alerta só chega por log e pelo endpoint. Entregar a uma pessoa (e-mail, Discord) e proteger a porta 4001 dependem da hospedagem (#55).

**Rastreador de erros (não implementado).** Quando houver hospedagem, ligar Sentry ou GlitchTip no site e na API só depois de remover PUUID e chave dos eventos antes do envio, manter `RIOT_API_KEY` fora de qualquer contexto capturado e atualizar `docs/security.md`. Nenhum dado sai da máquina hoje.

## Chave expirada: fila entupida e API travada

Sintoma visto em 2026-11-13: com a chave expirada, a fila `elofy-ingest` passou de 21 mil jobs, a agregação parou e a busca de partida travava até cair.

O que o worker faz agora:

- **Disjuntor**: depois de um 401 ou 403, os jobs que chamam a Riot (`seed-players`, `player-matches`, `ingest-match`) são pulados por 15 min, sem chamada. Os agendamentos os recriam de hora em hora. Reiniciar o worker com a chave nova zera o disjuntor.
- **Fila de manutenção** (`elofy-maintenance`, um worker só): agregação, Data Dragon, calendário e profissionais não esperam a coleta.
- **API com prazo**: a busca de invocador e de partida espera no máximo 2 s por vaga no limitador; depois responde 503 ("limite da Riot"), sem prender a pessoa atrás da coleta.

Para resolver: gerar a chave nova (`docs/riot-api-key.md`), trocar no `.env` e reiniciar o `pnpm dev` ou o worker.

## Produção

Não publicar com development key. Registrar o produto no Developer Portal e manter o aviso legal no rodapé. O limite da Riot fica no Redis e vale para todas as réplicas do worker e para a API.
