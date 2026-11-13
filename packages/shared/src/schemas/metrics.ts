import { z } from 'zod';

/** Códigos dos alertas operacionais do worker (issue #56). */
export const ALERT_CODES = [
  'collection_stalled',
  'queue_growing',
  'riot_key_rejected',
  'aggregation_stale',
] as const;
export const alertCodeSchema = z.enum(ALERT_CODES);
export type AlertCode = z.infer<typeof alertCodeSchema>;

export const alertSchema = z.object({
  code: alertCodeSchema,
  severity: z.enum(['warning', 'critical']),
  /** Motivo em texto, sem PUUID nem chave. */
  message: z.string().min(1),
});
export type Alert = z.infer<typeof alertSchema>;

/** Resposta de GET /metrics do worker: somente contagens agregadas, nada pessoal. */
export const workerMetricsResponseSchema = z.object({
  service: z.string().min(1),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
  matchesCollected: z.object({
    /** Partidas gravadas por região e hora cheia (UTC), últimas 24 h. */
    byPlatformHour: z.array(
      z.object({
        platform: z.string().min(1),
        hour: z.string().datetime(),
        count: z.number().int().nonnegative(),
      }),
    ),
    lastIngestedAt: z.string().datetime().nullable(),
  }),
  riot: z.object({
    /** Desde que o processo subiu. */
    rateLimited429: z.number().int().nonnegative(),
    authFailures: z.number().int().nonnegative(),
    lastAuthFailureAt: z.string().datetime().nullable(),
    lastAuthFailureStatus: z.union([z.literal(401), z.literal(403)]).nullable(),
  }),
  queue: z.object({
    waiting: z.number().int().nonnegative(),
    active: z.number().int().nonnegative(),
    delayed: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
  }),
  aggregation: z.object({
    lastAggregatedAt: z.string().datetime().nullable(),
    ageSeconds: z.number().nonnegative().nullable(),
  }),
  alerts: z.array(alertSchema),
});
export type WorkerMetricsResponse = z.infer<typeof workerMetricsResponseSchema>;
