import { boolean, index, integer, pgTable, smallint, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Partidas de campeonatos (calendário). Fonte isolada no pacote @elofy/esports.
 * A última sincronização bem-sucedida fica aqui: é o fallback quando a fonte cai.
 */
export const esportsMatches = pgTable(
  'esports_matches',
  {
    id: text('id').primaryKey(),
    source: text('source').notNull(),
    league: text('league').notNull(),
    tournament: text('tournament').notNull(),
    stage: text('stage'),
    team1: text('team1').notNull(),
    team2: text('team2').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    bestOf: smallint('best_of'),
    team1Score: integer('team1_score'),
    team2Score: integer('team2_score'),
    winner: smallint('winner'),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('esports_matches_starts_idx').on(t.startsAt),
    index('esports_matches_league_idx').on(t.league, t.startsAt),
  ],
);

/**
 * Jogos públicos de profissionais (Leaguepedia ScoreboardPlayers).
 * Itens finais e runa principal; não há ordem de compra nem conta de solo queue.
 */
export const proPlayerGames = pgTable(
  'pro_player_games',
  {
    id: text('id').primaryKey(),
    gameId: text('game_id').notNull(),
    player: text('player').notNull(),
    champion: text('champion').notNull(),
    championKey: text('champion_key').notNull(),
    role: text('role').notNull(),
    team: text('team').notNull(),
    opponentTeam: text('opponent_team'),
    opponentChampion: text('opponent_champion'),
    kills: integer('kills').notNull(),
    deaths: integer('deaths').notNull(),
    assists: integer('assists').notNull(),
    win: boolean('win'),
    items: text('items').notNull(),
    trinket: text('trinket'),
    keystone: text('keystone'),
    playedAt: timestamp('played_at', { withTimezone: true }).notNull(),
    lengthSeconds: integer('length_seconds'),
    league: text('league'),
    tournament: text('tournament').notNull(),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('pro_player_games_champion_idx').on(t.championKey, t.playedAt),
    index('pro_player_games_role_idx').on(t.role, t.playedAt),
  ],
);
