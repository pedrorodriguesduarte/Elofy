import { ALL_TIERS, LEAGUE_DIVISIONS, LEAGUE_QUEUE_TYPES, RIOT_PLATFORMS } from '@elofy/shared';
import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .default('false')
  .transform((v) => v === 'true' || v === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  RUN_MIGRATIONS: bool,
  MIGRATIONS_DIR: z.string().default('../../packages/db/drizzle'),

  /** Sem chave, o worker só sincroniza Data Dragon e agrega o que já existe. */
  RIOT_API_KEY: z.string().optional(),
  RIOT_PLATFORM: z.enum(RIOT_PLATFORMS).default('BR1'),
  /**
   * Regiões coletadas (vírgula). Padrão: todas as plataformas da Riot, com o BR1 primeiro.
   * Cada região tem o próprio limite na Riot e vira a própria partição de estatísticas.
   */
  INGEST_PLATFORMS: z
    .string()
    .default(RIOT_PLATFORMS.join(','))
    .transform((v) =>
      v
        .split(',')
        .map((p) => p.trim().toUpperCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.enum(RIOT_PLATFORMS)).min(1)),
  /** Limite de aplicação no formato da Riot (max:segundos). Padrão = chave pessoal/dev. */
  RIOT_APP_RATE_LIMIT: z.string().default('20:1,100:120'),

  INGEST_QUEUE: z.enum(LEAGUE_QUEUE_TYPES).default('RANKED_SOLO_5x5'),
  /** Elos coletados (vírgula). Cada elo vira uma partição. Padrão: do Ferro ao Desafiante. */
  INGEST_TIERS: z
    .string()
    .default(ALL_TIERS.join(','))
    .transform((v) =>
      v
        .split(',')
        .map((t) => t.trim().toUpperCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.enum(ALL_TIERS)).min(1)),
  INGEST_DIVISION: z.enum(LEAGUE_DIVISIONS).default('IV'),
  INGEST_PLAYER_CAP: z.coerce.number().int().positive().default(20),
  INGEST_MATCHES_PER_PLAYER: z.coerce.number().int().min(1).max(100).default(20),
  INGEST_FETCH_TIMELINE: bool,
  INGEST_EVERY_MINUTES: z.coerce.number().int().positive().default(60),
  /** Patches mais novos que entram na coleta e na agregação (issue #50). */
  RECENT_PATCHES: z.coerce.number().int().min(1).max(10).default(3),
  /** Busca só partidas dos últimos N dias (match-v5 startTime). ~3 patches de 2 semanas + folga. */
  INGEST_MAX_AGE_DAYS: z.coerce.number().int().min(1).max(365).default(45),
  AGGREGATE_EVERY_MINUTES: z.coerce.number().int().positive().default(30),
  /**
   * Jobs em paralelo. Padrão 16 (uma vaga por região): um job esperando a cota de uma
   * região não segura as outras (a Riot limita por região, #105).
   */
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(32).default(16),
  /** A Leaguepedia pede User-Agent identificável (com contato) para uso da API. */
  ESPORTS_USER_AGENT: z
    .string()
    .min(5)
    .default('ElofyCalendarBot/1.0 (+https://github.com/pedrorodriguesduarte/Elofy)'),
  /** Sem partida nova há N horas, o alerta de coleta parada dispara (issue #56). */
  ALERT_STALL_HOURS: z.coerce.number().positive().default(3),
  WORKER_HEALTH_PORT: z.coerce.number().int().positive().default(4001),
});

export type WorkerEnv = z.infer<typeof envSchema>;

export function loadWorkerEnv(source: NodeJS.ProcessEnv = process.env): WorkerEnv {
  // Strings vazias do .env contam como "não definido".
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, v]) => v !== ''));
  const parsed = envSchema.safeParse(cleaned);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Variáveis de ambiente inválidas:\n${details.join('\n')}`);
  }
  return parsed.data;
}
