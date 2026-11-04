import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/** Jogadores vistos pelo pipeline. PUUID é dado pessoal: nunca logar inteiro. */
export const players = pgTable('players', {
  puuid: text('puuid').primaryKey(),
  platform: text('platform').notNull(),
  gameName: text('game_name'),
  tagLine: text('tag_line'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const leagueSnapshots = pgTable(
  'league_snapshots',
  {
    id: serial('id').primaryKey(),
    puuid: text('puuid').notNull(),
    platform: text('platform').notNull(),
    queueType: text('queue_type').notNull(),
    tier: text('tier').notNull(),
    division: text('division'),
    leaguePoints: integer('league_points').notNull(),
    wins: integer('wins').notNull(),
    losses: integer('losses').notNull(),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('league_snapshots_puuid_idx').on(t.puuid, t.capturedAt)],
);

/**
 * Partidas ingeridas. matchId é a chave de idempotência.
 * tier = elo do jogador "semente" que trouxe a partida (a Riot não expõe elo por partida).
 */
export const matches = pgTable(
  'matches',
  {
    matchId: text('match_id').primaryKey(),
    platform: text('platform').notNull(),
    queueId: integer('queue_id').notNull(),
    gameVersion: text('game_version').notNull(),
    patch: text('patch').notNull(),
    tier: text('tier').notNull(),
    gameStartedAt: timestamp('game_started_at', { withTimezone: true }).notNull(),
    durationSec: integer('duration_sec').notNull(),
    isRemake: boolean('is_remake').notNull(),
    hasTimeline: boolean('has_timeline').notNull().default(false),
    ingestedAt: timestamp('ingested_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('matches_partition_idx').on(t.patch, t.platform, t.queueId, t.tier)],
);

export const participants = pgTable(
  'participants',
  {
    matchId: text('match_id')
      .notNull()
      .references(() => matches.matchId, { onDelete: 'cascade' }),
    participantId: smallint('participant_id').notNull(),
    puuid: text('puuid').notNull(),
    teamId: smallint('team_id').notNull(),
    championId: integer('champion_id').notNull(),
    role: text('role'),
    win: boolean('win').notNull(),
    kills: smallint('kills').notNull(),
    deaths: smallint('deaths').notNull(),
    assists: smallint('assists').notNull(),
    cs: integer('cs').notNull(),
    visionScore: real('vision_score').notNull(),
    goldEarned: integer('gold_earned').notNull(),
    damageToChampions: integer('damage_to_champions').notNull(),
    /** Itens finais (sem slots vazios nem trinket). */
    items: integer('items').array().notNull(),
    trinket: integer('trinket'),
    /** Par de feitiços ordenado (menor primeiro). */
    spells: integer('spells').array().notNull(),
    primaryStyle: integer('primary_style'),
    subStyle: integer('sub_style'),
    keystone: integer('keystone'),
    perks: integer('perks').array().notNull(),
    statPerks: integer('stat_perks').array().notNull(),
    /** Da timeline (null sem timeline). */
    skillOrder: text('skill_order'),
    startItems: integer('start_items').array(),
    buildOrder: integer('build_order').array(),
  },
  (t) => [
    primaryKey({ columns: [t.matchId, t.participantId] }),
    index('participants_puuid_idx').on(t.puuid),
    index('participants_champion_idx').on(t.championId, t.role),
  ],
);

export const matchBans = pgTable(
  'match_bans',
  {
    matchId: text('match_id')
      .notNull()
      .references(() => matches.matchId, { onDelete: 'cascade' }),
    teamId: smallint('team_id').notNull(),
    pickTurn: smallint('pick_turn').notNull(),
    championId: integer('champion_id').notNull(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.teamId, t.pickTurn] })],
);
