# ADR 0011 — Retenção do dado bruto

## Status

Proposto (2026-11-13). A decisão é do time. Responde à #57.

## Contexto

`matches`, `participants` e `match_bans` (`packages/db/src/schema/raw.ts`) só crescem. Hoje não há retenção. A agregação lê só a janela de `RECENT_PATCHES` (padrão 3) e apaga as estatísticas fora dela (`docs/architecture.md`). As partidas de patches antigos deixam de servir às estatísticas, mas continuam ocupando disco.

Dados citados nas issues #57 e #47 (2026-11-11): 3.699 partidas, todas do BR1, 36.990 linhas de participante; o worker estava parado desde 2026-11-06. Não havia banco local acessível nesta pesquisa (o Docker não estava rodando), então **o tamanho em bytes é hipótese**, não medição.

O que o código guarda (`raw.ts`):

- `matches`: id texto, plataforma, fila, versão, patch, elo, datas, duração, 2 booleanos. Índice `matches_partition_idx (patch, platform, queue_id, tier)`.
- `participants` (10 por partida): `puuid` texto, contadores, arrays de inteiros (`items`, `spells`, `perks`, `stat_perks`, e `start_items` e `build_order` só com timeline) e `skill_order`. Índices: PK `(match_id, participant_id)`, `participants_puuid_idx (puuid)` e `participants_champion_idx (champion_id, role)`.
- `match_bans`: até 10 por partida.
- `players` e `league_snapshots` também crescem (um snapshot por coleta).

`puuid` é dado pessoal (LGPD). Reter por mais tempo que o necessário é risco, e o prazo de retenção da política de privacidade depende desta decisão (`docs/security.md`). Isso **precisa de revisão humana**.

## Estimativa de crescimento (hipóteses)

Tamanho por partida em disco, com índices e overhead do Postgres: de **3 a 8 KB** (hipótese, não medido). Para as 3.699 partidas atuais daria ~11 a 30 MB.

Teto de vazão: a cota de aplicação padrão é `20:1,100:120` (`docs/architecture.md`), cerca de 3.000 chamadas por hora e 2,16 milhões por mês, divididas entre IDs de partidas, detalhe, timeline e ligas. A vazão real por região **ainda não foi medida** (critério da #47).

| Cenário (hipótese)            | Partidas/mês   | Participantes/mês | Disco/mês (3 a 8 KB/partida) |
| ----------------------------- | -------------- | ----------------- | ---------------------------- |
| 1 região, vazão baixa         | 100 mil        | 1 milhão          | ~0,3 a 0,8 GB                |
| várias regiões, vazão média   | 500 mil        | 5 milhões         | ~1,5 a 4 GB                  |
| teto da cota, tudo em detalhe | até ~2 milhões | até ~20 milhões   | ~6 a 16 GB                   |

São ordens de grandeza, não previsão. Timeline aumenta o tamanho e custa uma chamada extra. Refazer a tabela com a vazão e o tamanho medidos.

## Decisão (proposta)

1. **Depois de agregar, apagar partidas de patches fora da janela agregada.** Critério: `matches.patch` fora dos `RECENT_PATCHES` mais recentes **mais uma folga** (sugestão: janela + 1 patch, para a virada de patch não deixar a agregação sem dado). `participants` e `match_bans` saem por `ON DELETE CASCADE`.
2. Implementar como passo do job `aggregate`, depois de gravar as estatísticas, em lotes (por exemplo 5 a 10 mil partidas por transação) e idempotente. A seleção do que apagar é lógica pura em `apps/worker/src/pipeline/`, com teste sem banco.
3. Só apagar um patch depois de a agregação dele estar gravada e o `data_freshness` atualizado. Se a agregação falhar, não apagar.
4. A página da partida (`GET /v1/matches/:matchId`) e o histórico por invocador dependem do dado bruto: partidas apagadas deixam de abrir. Decidir se é aceitável ou se há prazo mínimo por data (por exemplo 30 dias, hipótese) além do patch.
5. `league_snapshots`: reter um prazo (sugestão: 90 dias, hipótese) ou reduzir para um por dia por jogador. Decisão do time.
6. `players` sem aparição em `participants` e sem snapshot recente podem ser removidos. Decisão do time e revisão da política de privacidade.
7. Depois de `DELETE` grandes, contar com o autovacuum e medir o inchaço (`pg_stat_user_tables.n_dead_tup`). Evitar `VACUUM FULL` sem janela, pois trava a tabela.
8. Se o apagamento em volume ficar caro, **particionar `matches` e `participants` por patch** (ou por mês) e descartar partições inteiras. Não decidido: só se a medição justificar, pois mexe em chaves e migrations.

## Índices a conferir

- `matches_partition_idx (patch, platform, queue_id, tier)`: serve ao filtro da agregação e ao apagamento por patch. Conferir com `EXPLAIN (ANALYZE, BUFFERS)`.
- `participants`: não há índice só em `match_id`; a PK composta `(match_id, participant_id)` o cobre como prefixo. Conferir o plano do join com `matches` na agregação.
- `participants_puuid_idx (puuid)` deve ser o maior índice (texto longo). Conferir se o uso (histórico por invocador) justifica o custo; é também o ponto de risco LGPD.
- `participants_champion_idx (champion_id, role)`: conferir se algo o usa, já que a leitura vai para as tabelas agregadas.
- `match_bans`: só a PK; conferir o plano da contagem de bans.
- Não adicionar índice sem medir uso (`pg_stat_user_indexes.idx_scan`).

## O que medir quando a #47 liberar a vazão

1. Partidas por hora por região com a chave atual, extrapoladas para o mês (refazer a tabela acima).
2. Tamanho real: `pg_total_relation_size` de `matches`, `participants`, `match_bans` e de cada índice; bytes por partida e por participante, com e sem timeline.
3. Duração do job `aggregate` e de cada partição com volume crescente (5x, 10x e 50x as 3.699 partidas atuais).
4. Tempo e inchaço de um `DELETE` em lote de um patch inteiro, com e sem partição.
5. Taxa de inserção e de conflito (`ON CONFLICT DO NOTHING`), para ver se a ingestão repete trabalho.
6. Crescimento de `league_snapshots` e `players`.
7. Uso de disco do servidor escolhido na ADR 0010 e tamanho do backup diário (o backup cresce com o banco).

## Consequências

- O banco passa a ter um teto aproximado, dado pela janela de patches. Isso também fixa o prazo de retenção para a política de privacidade (a revisar por um humano).
- O histórico de partidas antigas some. Os agregados ficam; o dado bruto não.
- Risco: um bug na seleção apaga dado ainda necessário. Mitiga-se com teste da lógica pura, apagamento só após a agregação gravada e lotes pequenos.
- Atualizar `docs/data-model.md` (retenção) e `docs/security.md` (prazo) quando for aceito.
