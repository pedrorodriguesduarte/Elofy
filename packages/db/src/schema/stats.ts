import { integer, pgTable, primaryKey, real, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Tabelas de leitura. Grão: patch + plataforma + fila + elo + função + campeão.
 * Toda linha guarda amostra (games), intervalo de Wilson, selo e computed_at.
 */
const grain = () => ({
  patch: text('patch').notNull(),
  platform: text('platform').notNull(),
  queueId: integer('queue_id').notNull(),
  tier: text('tier').notNull(),
  role: text('role').notNull(),
  championId: integer('champion_id').notNull(),
});

const winStats = () => ({
  games: integer('games').notNull(),
  wins: integer('wins').notNull(),
  winRate: real('win_rate').notNull(),
  winRateLow: real('win_rate_low').notNull(),
  winRateHigh: real('win_rate_high').notNull(),
  seal: text('seal').notNull(),
  computedAt: timestamp('computed_at', { withTimezone: true }).notNull(),
});

export const championStats = pgTable(
  'champion_stats',
  {
    ...grain(),
    ...winStats(),
    bans: integer('bans').notNull(),
    /** Partidas válidas na partição (patch + plataforma + fila + elo). */
    totalMatches: integer('total_matches').notNull(),
    pickRate: real('pick_rate').notNull(),
    banRate: real('ban_rate').notNull(),
  },
  (t) => [primaryKey({ columns: [t.patch, t.platform, t.queueId, t.tier, t.role, t.championId] })],
);

/**
 * Opções de build por campeão. kind:
 * keystone | rune_page | spells | item | start_items | core_build | skill_max | skill_start
 */
export const buildOptionStats = pgTable(
  'build_option_stats',
  {
    ...grain(),
    kind: text('kind').notNull(),
    optionKey: text('option_key').notNull(),
    ...winStats(),
    /** games / jogos do campeão na função. */
    pickRate: real('pick_rate').notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.patch, t.platform, t.queueId, t.tier, t.role, t.championId, t.kind, t.optionKey],
    }),
  ],
);

export const matchupStats = pgTable(
  'matchup_stats',
  {
    ...grain(),
    opponentChampionId: integer('opponent_champion_id').notNull(),
    ...winStats(),
  },
  (t) => [
    primaryKey({
      columns: [t.patch, t.platform, t.queueId, t.tier, t.role, t.championId, t.opponentChampionId],
    }),
  ],
);
