import { describe, expect, it } from 'vitest';
import { loadWorkerEnv } from './env';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
};

describe('loadWorkerEnv', () => {
  it('aplica padrões de BR1 / Ouro IV', () => {
    const env = loadWorkerEnv(base);
    expect(env).toMatchObject({
      RIOT_PLATFORM: 'BR1',
      INGEST_TIERS: ['SILVER', 'GOLD', 'PLATINUM', 'EMERALD'],
      INGEST_DIVISION: 'IV',
      INGEST_FETCH_TIMELINE: false,
    });
    expect(env.RIOT_API_KEY).toBeUndefined();
  });

  it('trata string vazia como ausente', () => {
    expect(loadWorkerEnv({ ...base, RIOT_API_KEY: '' }).RIOT_API_KEY).toBeUndefined();
  });

  it('falha sem DATABASE_URL', () => {
    expect(() => loadWorkerEnv({ REDIS_URL: base.REDIS_URL })).toThrow(/DATABASE_URL/);
  });

  it('rejeita tier inválido', () => {
    expect(() => loadWorkerEnv({ ...base, INGEST_TIERS: 'GOLD,MADEIRA' })).toThrow(/INGEST_TIERS/);
    expect(loadWorkerEnv({ ...base, INGEST_TIERS: ' gold , diamond ' }).INGEST_TIERS).toEqual([
      'GOLD',
      'DIAMOND',
    ]);
  });
});
