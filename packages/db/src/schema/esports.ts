import { index, integer, pgTable, smallint, text, timestamp } from 'drizzle-orm/pg-core';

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
