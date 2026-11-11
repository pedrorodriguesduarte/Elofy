import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  BODY_LIMIT_BYTES: z.coerce.number().int().positive().default(1_048_576),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
  /** Sem partida nova há mais que isto (com chave), o status avisa "coleta parada". */
  INGEST_STALE_MINUTES: z.coerce.number().int().positive().default(180),
  CACHE_TTL_SECONDS: z.coerce.number().int().min(0).default(300),
  ENABLE_DOCS: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  DATABASE_URL: z.string().url().optional(),
  REDIS_URL: z.string().url().optional(),
  /** Fase 3: busca de invocador sob demanda. Sem chave, a rota responde 503. */
  RIOT_API_KEY: z.string().optional(),
  RIOT_APP_RATE_LIMIT: z.string().default('20:1,100:120'),
});

export type BackendEnv = z.infer<typeof envSchema>;

export function loadBackendEnv(source: NodeJS.ProcessEnv = process.env): BackendEnv {
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== ''));
  const parsed = envSchema.safeParse(cleaned);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Variáveis de ambiente inválidas:\n${details.join('\n')}`);
  }
  return parsed.data;
}
