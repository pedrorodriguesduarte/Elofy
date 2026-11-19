import { z } from 'zod';
import { riotPlatformSchema, roleSchema } from '../constants/riot';
import { assetSchema, championRefSchema, localeSchema } from './api';

/**
 * Riot ID: "Nome#TAG". Limites conservadores (nome 3–16, tag 2–5) e sem
 * caracteres de controle; o valor vai codificado no path da Riot.
 */
export const riotIdSchema = z
  .string()
  .trim()
  .max(40)
  .regex(/^[^#\p{Cc}]{3,16}#[^#\p{Cc}\s]{2,5}$/u, 'Riot ID no formato Nome#TAG')
  .transform((v) => {
    const [gameName = '', tagLine = ''] = v.split('#');
    return { gameName: gameName.trim(), tagLine: tagLine.trim() };
  });

export const summonerQuerySchema = z.object({
  platform: riotPlatformSchema.default('BR1'),
  riotId: riotIdSchema,
  count: z.coerce.number().int().min(1).max(20).default(10),
  /** Página do histórico (match-v5 `start`). Limite de produto: até 200 partidas para trás. */
  start: z.coerce.number().int().min(0).max(200).default(0),
  locale: localeSchema,
});
export type SummonerQuery = z.input<typeof summonerQuerySchema>;

export const rankEntrySchema = z.object({
  queue: z.string(),
  tier: z.string(),
  division: z.string().nullable(),
  leaguePoints: z.number().int(),
  wins: z.number().int(),
  losses: z.number().int(),
  winRate: z.number(),
});
export type RankEntry = z.infer<typeof rankEntrySchema>;

export const matchSummarySchema = z.object({
  matchId: z.string(),
  queueId: z.number().int(),
  startedAt: z.string().datetime(),
  durationSec: z.number().int(),
  remake: z.boolean(),
  win: z.boolean(),
  champion: championRefSchema,
  role: roleSchema.nullable(),
  kills: z.number().int(),
  deaths: z.number().int(),
  assists: z.number().int(),
  cs: z.number().int(),
  visionScore: z.number(),
  goldEarned: z.number().int(),
  damageToChampions: z.number().int(),
  killParticipation: z.number(),
  items: z.array(assetSchema),
  spells: z.array(assetSchema),
  keystone: assetSchema.nullable(),
});
export type MatchSummary = z.infer<typeof matchSummarySchema>;

export const matchPlayerSchema = z.object({
  teamId: z.number().int(),
  you: z.boolean(),
  name: z.string().nullable(),
  champion: championRefSchema,
  role: roleSchema.nullable(),
  win: z.boolean(),
  kills: z.number().int(),
  deaths: z.number().int(),
  assists: z.number().int(),
  cs: z.number().int(),
  visionScore: z.number(),
  goldEarned: z.number().int(),
  damageToChampions: z.number().int(),
  level: z.number().int().nullable(),
  /** Seis slots na ordem da partida. Null é slot vazio, para a fileira não entortar. */
  items: z.array(assetSchema.nullable()),
  trinket: assetSchema.nullable(),
  spells: z.array(assetSchema),
  keystone: assetSchema.nullable(),
  /** Árvore primária e secundária (o estilo, não as runas). */
  primaryStyle: assetSchema.nullable(),
  secondaryStyle: assetSchema.nullable(),
  /** Runas na ordem: quatro da primária e duas da secundária. */
  runes: z.array(assetSchema),
});
export type MatchPlayer = z.infer<typeof matchPlayerSchema>;

export const matchDetailSchema = z.object({
  matchId: z.string(),
  queueId: z.number().int(),
  startedAt: z.string().datetime(),
  durationSec: z.number().int(),
  platform: z.string(),
  /**
   * `riot`: detalhe completo da API da Riot. `archive`: partida que o worker já tinha
   * coletado, lida do banco quando a Riot recusa (sem nível e sem a posição de cada item).
   */
  source: z.enum(['riot', 'archive']).default('riot'),
  players: z.array(matchPlayerSchema),
});
export type MatchDetail = z.infer<typeof matchDetailSchema>;

export const matchDetailQuerySchema = z.object({
  platform: riotPlatformSchema.default('BR1'),
  /** Marca o jogador na partida. O PUUID não volta na resposta. */
  riotId: riotIdSchema.optional(),
  locale: localeSchema,
});
export type MatchDetailQuery = z.input<typeof matchDetailQuerySchema>;

export const PERFORMANCE_METRICS = [
  'csPerMin',
  'visionPerMin',
  'deaths',
  'killParticipation',
  'damagePerMin',
] as const;
export type PerformanceMetric = (typeof PERFORMANCE_METRICS)[number];
/** Métricas onde menor é melhor. */
export const LOWER_IS_BETTER: ReadonlySet<PerformanceMetric> = new Set(['deaths']);

export const metricsSchema = z.object({
  csPerMin: z.number(),
  visionPerMin: z.number(),
  deaths: z.number(),
  killParticipation: z.number(),
  damagePerMin: z.number(),
});
export type Metrics = z.infer<typeof metricsSchema>;

export const gapSchema = z.object({
  role: roleSchema,
  currentTier: z.string(),
  nextTier: z.string().nullable(),
  you: metricsSchema,
  youGames: z.number().int(),
  current: metricsSchema.nullable(),
  currentSample: z.number().int(),
  next: metricsSchema.nullable(),
  nextSample: z.number().int(),
});
export type Gap = z.infer<typeof gapSchema>;

export const summonerResponseSchema = z.object({
  account: z.object({ gameName: z.string(), tagLine: z.string(), platform: z.string() }),
  profile: z.object({
    level: z.number().int(),
    profileIconId: z.number().int(),
    icon: z.string().url().nullable(),
  }),
  ranks: z.array(rankEntrySchema),
  matches: z.array(matchSummarySchema),
  averages: metricsSchema
    .extend({ games: z.number().int(), wins: z.number().int(), kda: z.number() })
    .nullable(),
  gap: gapSchema.nullable(),
  /** Página do histórico. Médias e gap só existem na primeira (partidas mais recentes). */
  page: z
    .object({ start: z.number().int(), count: z.number().int(), hasMore: z.boolean() })
    .default({ start: 0, count: 0, hasMore: false }),
  fetchedAt: z.string().datetime(),
});
export type SummonerResponse = z.infer<typeof summonerResponseSchema>;
