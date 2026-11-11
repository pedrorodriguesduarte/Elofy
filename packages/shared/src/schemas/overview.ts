import { z } from 'zod';
import { roleSchema } from '../constants/riot';
import {
  championRefSchema,
  gradeSchema,
  partitionQuerySchema,
  partitionSchema,
  statSchema,
} from './api';

/** Painel do meta (home): o que está forte, mais escolhidos, mais banidos, quem subiu/caiu. */
export const overviewQuerySchema = partitionQuerySchema;

export const overviewRowSchema = z.object({
  champion: championRefSchema,
  role: roleSchema.nullable(),
  grade: gradeSchema,
  stats: statSchema,
  pickRate: z.number(),
  banRate: z.number(),
  /** Variação da taxa de vitória contra o patch anterior (pontos percentuais / 100). */
  delta: z.number().nullable(),
});
export type OverviewRow = z.infer<typeof overviewRowSchema>;

export const overviewResponseSchema = z.object({
  partition: partitionSchema.nullable(),
  previousPatch: z.string().nullable(),
  strongest: z.array(overviewRowSchema),
  mostPicked: z.array(overviewRowSchema),
  mostBanned: z.array(overviewRowSchema),
  byRole: z.array(z.object({ role: roleSchema, rows: z.array(overviewRowSchema) })),
  risers: z.array(overviewRowSchema),
  fallers: z.array(overviewRowSchema),
});
export type OverviewResponse = z.infer<typeof overviewResponseSchema>;

/** Situação dos dados (para o usuário saber o que falta configurar). */
export const statusResponseSchema = z.object({
  riotKeyConfigured: z.boolean(),
  ddragonVersion: z.string().nullable(),
  currentPatch: z.string().nullable(),
  champions: z.number().int(),
  matches: z.number().int(),
  lastMatchAt: z.string().datetime().nullable(),
  /** Coleta parada: com chave, nenhuma partida nova há mais que INGEST_STALE_MINUTES. */
  ingestStale: z.boolean().default(false),
  /** Partidas e última coleta por região (só as que têm partidas). */
  byPlatform: z
    .array(
      z.object({
        platform: z.string(),
        matches: z.number().int(),
        lastMatchAt: z.string().datetime().nullable(),
      }),
    )
    .default([]),
  lastAggregationAt: z.string().datetime().nullable(),
  /** Última agregação de cada patch (a mais recente entre elos e filas), do mais novo ao mais velho. */
  aggregationsByPatch: z
    .array(z.object({ patch: z.string(), updatedAt: z.string().datetime() }))
    .default([]),
  esportsMatches: z.number().int(),
  esportsSyncedAt: z.string().datetime().nullable(),
});
export type StatusResponse = z.infer<typeof statusResponseSchema>;
