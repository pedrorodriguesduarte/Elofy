import path from 'node:path';
import { createDb, migrateDatabase } from '@elofy/db';
import { createLeaguepediaSource } from '@elofy/esports';
import {
  createDdragonClient,
  createRiotApi,
  parseRateLimitSpec,
  RedisRiotRateLimiter,
  RiotHttp,
} from '@elofy/riot-client';
import { Redis } from 'ioredis';
import pino from 'pino';
import { loadWorkerEnv } from './config/env';
import { startWorkerHealthServer } from './health';
import { makeEnqueue, type JobContext } from './jobs/context';
import { createIngestQueue, createIngestWorker, scheduleRecurringJobs } from './jobs/runtime';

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
  const riot = env.RIOT_API_KEY
    ? createRiotApi(
        new RiotHttp({
          apiKey: env.RIOT_API_KEY,
          appLimits,
          // Limite no Redis: várias réplicas do worker e a API dividem a mesma cota (issue #35).
          limiter: new RedisRiotRateLimiter(redis, appLimits),
          onEvent: (event) => logger.warn(event, 'riot: limite/retry'),
        }),
        env.RIOT_PLATFORM,
      )
    : null;
  if (!riot) logger.warn('RIOT_API_KEY ausente: só Data Dragon e agregação rodarão');

  const queue = createIngestQueue(redis);
  const ctx: JobContext = {
    env,
    db,
    riot,
    ddragon: createDdragonClient(),
    esports: createLeaguepediaSource({ userAgent: env.ESPORTS_USER_AGENT }),
    logger,
    enqueue: makeEnqueue(queue),
  };
  const worker = createIngestWorker(redis, ctx, env.WORKER_CONCURRENCY);
  await scheduleRecurringJobs(queue, ctx);

  const health = startWorkerHealthServer(env.WORKER_HEALTH_PORT, async () => ({
    redis: (await redis.ping()) === 'PONG',
    database: await db.execute('select 1').then(
      () => true,
      () => false,
    ),
  }));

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
    health.close();
    await worker.close();
    await queue.close();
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
