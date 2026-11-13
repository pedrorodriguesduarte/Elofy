import path from 'node:path';
import { createDb, migrateDatabase } from '@elofy/db';
import { createLeaguepediaSource } from '@elofy/esports';
import {
  createDdragonClient,
  createRiotApi,
  parseRateLimitSpec,
  RedisRiotRateLimiter,
  type RiotApi,
  RiotHttp,
} from '@elofy/riot-client';
import { type RiotPlatform } from '@elofy/shared';
import { Redis } from 'ioredis';
import pino from 'pino';
import { loadWorkerEnv } from './config/env';
import { startWorkerHealthServer } from './health';
import { createMonitor, MetricsRegistry } from './metrics';
import { makeEnqueue, type JobContext } from './jobs/context';
import {
  createIngestQueue,
  createIngestWorker,
  createMaintenanceQueue,
  scheduleRecurringJobs,
} from './jobs/runtime';
import { MAINTENANCE_QUEUE_NAME } from './jobs/definitions';

async function main() {
  const env = loadWorkerEnv();
  const logger = pino({
    level: env.LOG_LEVEL,
    redact: { paths: ['RIOT_API_KEY', 'apiKey', 'key', 'puuid', '*.puuid'], censor: '[Redacted]' },
  });

  if (env.RUN_MIGRATIONS) {
    await migrateDatabase(env.DATABASE_URL, path.resolve(env.MIGRATIONS_DIR));
    logger.info('migrations aplicadas');
  }

  const db = createDb(env.DATABASE_URL);
  const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });

  const appLimits = parseRateLimitSpec(env.RIOT_APP_RATE_LIMIT);
  const metrics = new MetricsRegistry();
  const http = env.RIOT_API_KEY
    ? new RiotHttp({
        apiKey: env.RIOT_API_KEY,
        appLimits,
        // Limite no Redis: várias réplicas do worker e a API dividem a mesma cota (issue #35).
        limiter: new RedisRiotRateLimiter(redis, appLimits),
        onEvent: (event) => {
          metrics.onRiotEvent(event);
          logger.warn(event, 'riot: limite/retry');
        },
      })
    : null;
  // Um cliente por plataforma. A cota da chave é única; o limite de método continua por região.
  const clients = new Map<RiotPlatform, RiotApi>();
  const riotFor = (platform: RiotPlatform): RiotApi | null => {
    if (!http) return null;
    let api = clients.get(platform);
    if (!api) {
      api = createRiotApi(http, platform);
      clients.set(platform, api);
    }
    return api;
  };
  const riot = riotFor(env.RIOT_PLATFORM);
  if (!riot) logger.warn('RIOT_API_KEY ausente: só Data Dragon e agregação rodarão');

  const queue = createIngestQueue(redis);
  const ctx: JobContext = {
    env,
    db,
    riot,
    riotFor,
    ddragon: createDdragonClient(),
    esports: createLeaguepediaSource({ userAgent: env.ESPORTS_USER_AGENT }),
    logger,
    metrics,
    enqueue: makeEnqueue(queue),
  };
  const worker = createIngestWorker(redis, ctx, env.WORKER_CONCURRENCY);
  // Fila de manutenção com um worker só: agregação e sync não esperam a coleta.
  const maintenance = createMaintenanceQueue(redis);
  const maintenanceWorker = createIngestWorker(redis, ctx, 1, MAINTENANCE_QUEUE_NAME);
  await scheduleRecurringJobs(queue, ctx, maintenance);

  const monitor = createMonitor({
    db,
    queue,
    registry: metrics,
    logger,
    collectionEnabled: ctx.riot !== null,
    aggregateEveryMinutes: env.AGGREGATE_EVERY_MINUTES,
    thresholds: { stallHours: env.ALERT_STALL_HOURS },
  });
  monitor.start();

  const health = startWorkerHealthServer(
    env.WORKER_HEALTH_PORT,
    async () => ({
      redis: (await redis.ping()) === 'PONG',
      database: await db.execute('select 1').then(
        () => true,
        () => false,
      ),
    }),
    monitor.collect,
  );

  logger.info(
    {
      platform: env.RIOT_PLATFORM,
      ingest: `${env.INGEST_QUEUE} ${env.INGEST_TIERS.join('/')} ${env.INGEST_DIVISION}`,
      timeline: env.INGEST_FETCH_TIMELINE,
      concurrency: env.WORKER_CONCURRENCY,
    },
    'worker Elofy rodando',
  );

  const shutdown = async () => {
    logger.info('encerrando worker');
    monitor.stop();
    health.close();
    await worker.close();
    await maintenanceWorker.close();
    await queue.close();
    await maintenance.close();
    redis.disconnect();
    await db.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
