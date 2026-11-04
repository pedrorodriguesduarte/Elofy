import { type Redis } from 'ioredis';

export type Cache = {
  wrap<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T>;
};

/** Sem Redis (testes/dev): sempre calcula. */
export const noopCache: Cache = { wrap: (_key, _ttl, fn) => fn() };

/** Cache de respostas em Redis. Falha de Redis nunca derruba a requisição. */
export function redisCache(redis: Redis, prefix = 'elofy:api:'): Cache {
  return {
    async wrap(key, ttl, fn) {
      if (ttl <= 0) return fn();
      const fullKey = prefix + key;
      try {
        const hit = await redis.get(fullKey);
        if (hit) return JSON.parse(hit);
      } catch {
        // segue sem cache
      }
      const value = await fn();
      redis.set(fullKey, JSON.stringify(value), 'EX', ttl).catch(() => {});
      return value;
    },
  };
}
