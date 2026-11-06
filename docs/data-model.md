# Modelo de dados

PostgreSQL + Drizzle. Schema em `packages/db/src/schema/`, migrations em `packages/db/drizzle/`.

```mermaid
erDiagram
  matches ||--|{ participants : "10 por partida"
  matches ||--o{ match_bans : bans
  players ||--o{ participants : jogou
  players ||--o{ league_snapshots : "elo ao longo do tempo"
  champion_stats ||--o{ build_option_stats : "mesmo grão"
  champion_stats ||--o{ matchup_stats : "mesmo grão"
```

## Dados brutos (`schema/raw.ts`)

| Tabela             | Chave                            | Conteúdo                                                                                                     |
| ------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `players`          | `puuid`                          | Riot ID mais recente visto                                                                                   |
| `league_snapshots` | `id`                             | tier, divisão, PDL, vitórias/derrotas no momento da coleta                                                   |
| `matches`          | `match_id`                       | plataforma, fila, `game_version`, **patch**, **tier** (do jogador semente), duração, remake, se tem timeline |
| `participants`     | `match_id + participant_id`      | campeão, função, KDA, CS, visão, ouro, dano, itens finais, spells, runas, ordem de skills/compra (timeline)  |
| `match_bans`       | `match_id + team_id + pick_turn` | campeão banido                                                                                               |

## Estático (`schema/static.ts`)

| Tabela      | Chave                            | Conteúdo                                       |
| ----------- | -------------------------------- | ---------------------------------------------- |
| `champions` | `version + locale + champion_id` | nome, slug, título, tags, imagem (Data Dragon) |

## Leitura (`schema/stats.ts`)

Grão comum: **`patch + platform + queue_id + tier + role + champion_id`**.
Toda linha tem `games`, `wins`, `win_rate`, `win_rate_low`, `win_rate_high` (Wilson 95%), `seal` e `computed_at`.

| Tabela               | Chave extra            | Campos extras                                    |
| -------------------- | ---------------------- | ------------------------------------------------ |
| `champion_stats`     | —                      | `bans`, `total_matches`, `pick_rate`, `ban_rate` |
| `build_option_stats` | `kind + option_key`    | `pick_rate` (sobre os jogos do campeão)          |
| `matchup_stats`      | `opponent_champion_id` | —                                                |

Tipos de `build_option_stats.kind`:

| kind          | option_key (exemplo)                                       | Precisa de timeline |
| ------------- | ---------------------------------------------------------- | ------------------- |
| `keystone`    | `8008`                                                     | não                 |
| `rune_page`   | `8000:8008-9111-9104-8014\|8300:8304-8345\|5005-5008-5011` | não                 |
| `spells`      | `4-14`                                                     | não                 |
| `item`        | `6672` (cada item final)                                   | não                 |
| `start_items` | `1055-2003`                                                | sim                 |
| `core_build`  | `6672>3006>3031`                                           | sim                 |
| `skill_max`   | `Q>E>W`                                                    | sim                 |
| `skill_start` | `QEW`                                                      | sim                 |

A agregação apaga e regrava a partição numa transação, então a leitura nunca vê estado parcial.

## Operacional

`data_freshness(key, label, updated_at)`: última agregação por partição. A UI usa para mostrar "atualizado em".

## Profissionais (`schema/esports.ts`)

`pro_player_games`: uma linha por jogador em uma partida pública da Leaguepedia (ScoreboardPlayers + duração de ScoreboardGames). Campeão, rota, KDA, runa principal, itens finais (lista, sem ordem de compra) e o campeão adversário da mesma rota quando os dois lados vieram na mesma coleta. Não guarda conta da Riot.

## Selo de confiança

Wilson 95% sobre a taxa de vitória (`packages/shared/src/confidence/wilson.ts`):

| Selo  | Regra                                     | Na prática (taxa ~50%) |
| ----- | ----------------------------------------- | ---------------------- |
| baixa | n < 30 **ou** largura do intervalo > 0,15 | até ~170 jogos         |
| média | n ≥ 30 e largura ≤ 0,15                   | ~170 a ~1 060 jogos    |
| alta  | n ≥ 200 e largura ≤ 0,06                  | ~1 070+ jogos          |

## Comandos

```bash
pnpm db:generate   # gera migration a partir do schema
pnpm db:migrate    # aplica (o worker também aplica com RUN_MIGRATIONS=true)
```
