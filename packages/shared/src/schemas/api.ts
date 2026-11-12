import { z } from 'zod';
import { confidenceSealSchema } from '../confidence/schema';
import { LOCALES } from '../constants/design';
import { partitionTierSchema, riotPlatformSchema, roleSchema } from '../constants/riot';

/**
 * Contratos da API pública do Elofy (fonte única: backend valida, frontend tipa).
 */

export const rankedQueueSchema = z.enum(['RANKED_SOLO_5x5', 'RANKED_FLEX_SR']);
export type RankedQueue = z.infer<typeof rankedQueueSchema>;
export const patchSchema = z.string().regex(/^\d{1,2}\.\d{1,2}$/, 'patch no formato 16.21');
export const localeSchema = z.enum(LOCALES).default('pt-BR');
export const gradeSchema = z.enum(['S', 'A', 'B', 'C', 'D', '?']);

/** Filtros comuns. tier/patch ausentes = partição com mais dados no patch mais recente. */
export const partitionQuerySchema = z.object({
  platform: riotPlatformSchema.default('BR1'),
  queue: rankedQueueSchema.default('RANKED_SOLO_5x5'),
  tier: partitionTierSchema.optional(),
  patch: patchSchema.optional(),
  locale: localeSchema,
});
export type PartitionQuery = z.input<typeof partitionQuerySchema>;

export const partitionSchema = z.object({
  platform: z.string(),
  queue: rankedQueueSchema,
  tier: z.string(),
  patch: z.string(),
  totalMatches: z.number().int(),
  updatedAt: z.string().datetime().nullable(),
});
export type PartitionInfo = z.infer<typeof partitionSchema>;

export const statSchema = z.object({
  games: z.number().int(),
  wins: z.number().int(),
  winRate: z.number(),
  winRateLow: z.number(),
  winRateHigh: z.number(),
  seal: confidenceSealSchema,
});
export type Stat = z.infer<typeof statSchema>;

export const championRefSchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  name: z.string(),
  image: z.string().url().nullable(),
});
export type ChampionRef = z.infer<typeof championRefSchema>;

export const assetSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  image: z.string().url().nullable(),
});
export type Asset = z.infer<typeof assetSchema>;

/* ---------- /v1/meta/filters ---------- */

export const metaFiltersResponseSchema = z.object({
  partitions: z.array(partitionSchema),
  latestPatch: z.string().nullable(),
  ddragonVersion: z.string().nullable(),
  /** Patches reais do Data Dragon (mais novo primeiro). */
  patches: z.array(z.string()),
  currentPatch: z.string().nullable(),
});
export type MetaFiltersResponse = z.infer<typeof metaFiltersResponseSchema>;

/* ---------- /v1/tier-list ---------- */

export const tierListQuerySchema = partitionQuerySchema.extend({ role: roleSchema.optional() });
export type TierListQuery = z.input<typeof tierListQuerySchema>;

export const tierListRowSchema = z.object({
  champion: championRefSchema,
  role: roleSchema,
  grade: gradeSchema,
  stats: statSchema,
  pickRate: z.number(),
  banRate: z.number(),
});
export type TierListRow = z.infer<typeof tierListRowSchema>;

export const tierListResponseSchema = z.object({
  partition: partitionSchema.nullable(),
  rows: z.array(tierListRowSchema),
});
export type TierListResponse = z.infer<typeof tierListResponseSchema>;

/* ---------- /v1/champions/:slug ---------- */

export const championQuerySchema = partitionQuerySchema.extend({ role: roleSchema.optional() });
export type ChampionQuery = z.input<typeof championQuerySchema>;

export const buildOptionSchema = z.object({
  key: z.string(),
  stats: statSchema,
  pickRate: z.number(),
  /** Itens/runas/feitiços que compõem a opção, já com nome e imagem. */
  parts: z.array(assetSchema),
});
export type BuildOption = z.infer<typeof buildOptionSchema>;

export const championBuildsSchema = z.object({
  keystone: z.array(buildOptionSchema),
  runePage: z.array(buildOptionSchema),
  spells: z.array(buildOptionSchema),
  items: z.array(buildOptionSchema),
  startItems: z.array(buildOptionSchema),
  coreBuild: z.array(buildOptionSchema),
  skillMax: z.array(buildOptionSchema),
  skillStart: z.array(buildOptionSchema),
});
export type ChampionBuilds = z.infer<typeof championBuildsSchema>;

export const matchupSchema = z.object({ opponent: championRefSchema, stats: statSchema });
export type Matchup = z.infer<typeof matchupSchema>;

export const abilitySchema = z.object({
  key: z.enum(['P', 'Q', 'W', 'E', 'R']),
  name: z.string(),
  description: z.string(),
  image: z.string().url(),
  cooldown: z.string().nullable(),
  cost: z.string().nullable(),
  maxRank: z.number().int().nullable(),
});
export type Ability = z.infer<typeof abilitySchema>;

export const championDetailsSchema = z.object({
  lore: z.string().nullable(),
  partype: z.string().nullable(),
  splash: z.string().url(),
  centered: z.string().url(),
  abilities: z.array(abilitySchema),
  skins: z.array(
    z.object({
      num: z.number().int(),
      name: z.string(),
      splash: z.string().url(),
      loading: z.string().url(),
    }),
  ),
  allyTips: z.array(z.string()),
  enemyTips: z.array(z.string()),
  info: z.object({ attack: z.number(), defense: z.number(), magic: z.number() }).nullable(),
});
export type ChampionDetails = z.infer<typeof championDetailsSchema>;

export const championResponseSchema = z.object({
  partition: partitionSchema.nullable(),
  champion: championRefSchema.extend({ title: z.string().nullable(), tags: z.array(z.string()) }),
  details: championDetailsSchema.nullable(),
  role: roleSchema.nullable(),
  roles: z.array(z.object({ role: roleSchema, games: z.number().int(), pickRate: z.number() })),
  summary: z
    .object({ stats: statSchema, pickRate: z.number(), banRate: z.number(), grade: gradeSchema })
    .nullable(),
  builds: championBuildsSchema,
  matchups: z.array(matchupSchema),
  byTier: z.array(
    z.object({
      tier: z.string(),
      stats: statSchema,
      pickRate: z.number(),
      totalMatches: z.number().int(),
    }),
  ),
});
export type ChampionResponse = z.infer<typeof championResponseSchema>;

/* ---------- erros ---------- */

export const apiErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  details: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/* ---------- /v1/champions ---------- */

export const championListQuerySchema = z.object({ locale: localeSchema });
export const championListResponseSchema = z.object({
  ddragonVersion: z.string().nullable(),
  /** Rotas de cada campeão vêm das partidas reais coletadas (teamPosition); vazio sem dados. */
  champions: z.array(
    championRefSchema.extend({ tags: z.array(z.string()), roles: z.array(roleSchema) }),
  ),
  rolesSample: z.number().int(),
  /** De onde vieram as rotas: partidas da Riot, reserva comunitária ou nenhuma. */
  rolesSource: z.enum(['matches', 'community', 'none']),
});
export type ChampionListResponse = z.infer<typeof championListResponseSchema>;

/* ---------- /v1/items, /v1/runes, /v1/spells ---------- */

export const staticQuerySchema = z.object({ locale: localeSchema });

export const itemSchema = assetSchema.extend({
  plaintext: z.string().nullable(),
  details: z.string().nullable(),
  tags: z.array(z.string()),
  goldTotal: z.number().nullable(),
  from: z.array(z.number().int()),
  into: z.array(z.number().int()),
  depth: z.number().int(),
});
export type Item = z.infer<typeof itemSchema>;
export const itemsResponseSchema = z.object({
  version: z.string().nullable(),
  items: z.array(itemSchema),
});
export type ItemsResponse = z.infer<typeof itemsResponseSchema>;

export const runeSchema = assetSchema.extend({
  description: z.string().nullable(),
  details: z.string().nullable(),
});
export const runeTreeSchema = assetSchema.extend({ rows: z.array(z.array(runeSchema)) });
export type RuneTree = z.infer<typeof runeTreeSchema>;
export const runesResponseSchema = z.object({
  version: z.string().nullable(),
  trees: z.array(runeTreeSchema),
});
export type RunesResponse = z.infer<typeof runesResponseSchema>;

export const spellsResponseSchema = z.object({
  version: z.string().nullable(),
  spells: z.array(
    assetSchema.extend({ description: z.string().nullable(), modes: z.array(z.string()) }),
  ),
});
export type SpellsResponse = z.infer<typeof spellsResponseSchema>;
