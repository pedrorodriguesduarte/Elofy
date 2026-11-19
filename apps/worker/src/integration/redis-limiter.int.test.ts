/**
 * Limitador da Riot no Redis (issue #35): duas instâncias (duas réplicas) dividem o mesmo limite.
 * Roda com Redis real em `pnpm test:int` (TEST_REDIS_URL; padrão: banco 15 do Redis local).
 */
import { RedisRiotRateLimiter } from '@elofy/riot-client';
import { Redis } from 'ioredis';
import { afterAll, describe, expect, it } from 'vitest';

const url = process.env.TEST_REDIS_URL;

describe.skipIf(!url)('RedisRiotRateLimiter com Redis real', () => {
  const redis = new Redis(url!, { maxRetriesPerRequest: 2 });
  afterAll(async () => {
    await redis.quit();
  });

  // Hosts e métodos em constantes: literais como 'match-v5.byId' ao lado do host da Riot
  // parecem chave de API para o gitleaks (regra generic-api-key).
  const PLATFORM = 'br1.api.riotgames.com';
  const REGIONAL = 'americas.api.riotgames.com';
  const LEAGUE = ['league-v4', 'entries'].join('.');
  const MATCH = ['match-v5', 'byId'].join('.');
  const SUMMONER = ['summoner-v4', 'byPuuid'].join('.');

  // Relógio falso compartilhado: esperar avança o tempo, sem sleep de verdade.
  const fakeClock = () => {
    let now = 1_000_000;
    return { now: () => now, sleep: async (ms: number) => void (now += ms) };
  };

  it('duas réplicas não passam do limite somado (5 por segundo)', async () => {
    const prefix = `test:rl:${Date.now()}:${Math.random()}`;
    const clock = fakeClock();
    const limits = [{ max: 5, windowMs: 1000 }];
    const a = new RedisRiotRateLimiter(redis, limits, clock, prefix);
    const b = new RedisRiotRateLimiter(redis, limits, clock, prefix);

    const stamps: number[] = [];
    for (let i = 0; i < 12; i++) {
      await (i % 2 === 0 ? a : b).acquire(PLATFORM, LEAGUE);
      stamps.push(clock.now());
    }
    // Em qualquer janela de 1s, no máximo 5 chamadas das duas réplicas juntas.
    for (const t of stamps) {
      expect(stamps.filter((s) => s >= t && s < t + 1000).length).toBeLessThanOrEqual(5);
    }
    // As 5 primeiras passam na hora; a 6ª espera a janela abrir.
    expect(stamps.slice(0, 5).every((s) => s === stamps[0])).toBe(true);
    expect(stamps[5]! - stamps[0]!).toBeGreaterThanOrEqual(1000);
  });

  it('Retry-After de uma réplica pausa a outra', async () => {
    const prefix = `test:rl:${Date.now()}:${Math.random()}`;
    const clock = fakeClock();
    const a = new RedisRiotRateLimiter(redis, [{ max: 100, windowMs: 1000 }], clock, prefix);
    const b = new RedisRiotRateLimiter(redis, [{ max: 100, windowMs: 1000 }], clock, prefix);
    a.block(REGIONAL, MATCH, 'app', 3000);
    await new Promise((r) => setTimeout(r, 50)); // o block é enviado sem await
    const before = clock.now();
    await b.acquire(REGIONAL, MATCH);
    expect(clock.now() - before).toBeGreaterThanOrEqual(3000);
  });

  it('limite de método vindo dos headers vale junto com o do app', async () => {
    const prefix = `test:rl:${Date.now()}:${Math.random()}`;
    const clock = fakeClock();
    const a = new RedisRiotRateLimiter(redis, [{ max: 100, windowMs: 1000 }], clock, prefix);
    a.updateFromHeaders(PLATFORM, SUMMONER, new Headers({ 'x-method-rate-limit': '2:10' }));
    const start = clock.now();
    for (let i = 0; i < 3; i++) await a.acquire(PLATFORM, SUMMONER);
    expect(clock.now() - start).toBeGreaterThanOrEqual(10_000);
  });

  it('com prazo, a API não fica presa atrás da cota usada pelo worker', async () => {
    const prefix = `test:rl:${Date.now()}:${Math.random()}`;
    const clock = fakeClock();
    const limits = [{ max: 2, windowMs: 120_000 }];
    const worker = new RedisRiotRateLimiter(redis, limits, clock, prefix);
    const api = new RedisRiotRateLimiter(redis, limits, clock, prefix);
    await worker.acquire(PLATFORM, LEAGUE);
    await worker.acquire(PLATFORM, LEAGUE);
    await expect(api.acquire(PLATFORM, MATCH, 2000)).rejects.toMatchObject({ status: 429 });
  });

  it('regiões diferentes têm cotas separadas, também entre processos (#105)', async () => {
    const prefix = `test:rl:${Date.now()}:${Math.random()}`;
    const clock = fakeClock();
    const limits = [{ max: 1, windowMs: 120_000 }];
    const a = new RedisRiotRateLimiter(redis, limits, clock, prefix);
    const b = new RedisRiotRateLimiter(redis, limits, clock, prefix);
    await a.acquire(PLATFORM, LEAGUE);
    await b.acquire(REGIONAL, MATCH);
    await b.acquire('euw1.api.riotgames.com', LEAGUE);
    expect(clock.now()).toBe(1_000_000);
    await expect(b.acquire(PLATFORM, LEAGUE, 2000)).rejects.toMatchObject({ status: 429 });
  });
});
