import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  timestamp: z.string().datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const readyResponseSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  service: z.string().min(1),
  checks: z.record(z.string(), z.boolean()),
  timestamp: z.string().datetime(),
});

export type ReadyResponse = z.infer<typeof readyResponseSchema>;
