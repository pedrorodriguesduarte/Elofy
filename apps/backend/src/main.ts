import { createDb } from '@elofy/db';
import { Redis } from 'ioredis';
import { buildApp } from './app';
import { loadBackendEnv } from './config/env';
import { noopCache, redisCache } from './lib/cache';
import { type AppDeps } from './lib/deps';
import { createRiotHttpFromEnv } from './lib/riot';

async function main() {
  const env = loadBackendEnv();
  const db = env.DATABASE_URL ? createDb(env.DATABASE_URL) : null;
  const redis = env.REDIS_URL
    ? new Redis(env.REDIS_URL, { maxRetriesPerRequest: 2, lazyConnect: false })
    : null;

  const deps: AppDeps = {
    db,
    cache: redis ? redisCache(redis) : noopCache,
    riotHttp: createRiotHttpFromEnv(env, redis),
    ...(redis ? { pingRedis: async () => (await redis.ping()) === 'PONG' } : {}),
  };
  const app = await buildApp(env, deps);

  const shutdown = async () => {
    await app.close();
    redis?.disconnect();
    await db?.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  try {
    await app.listen({ host: env.API_HOST, port: env.API_PORT });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
