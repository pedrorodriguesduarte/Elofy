import { describe, expect, it } from 'vitest';
import { loadWorkerEnv } from './env';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
};

describe('loadWorkerEnv', () => {
  it('aplica padrões de BR1 e de todos os elos', () => {
    const env = loadWorkerEnv(base);
    expect(env).toMatchObject({
      RIOT_PLATFORM: 'BR1',
      INGEST_TIERS: [
        'IRON',
        'BRONZE',
        'SILVER',
        'GOLD',
        'PLATINUM',
        'EMERALD',
        'DIAMOND',
        'MASTER',
        'GRANDMASTER',
        'CHALLENGER',
      ],
      INGEST_DIVISION: 'IV',
      INGEST_FETCH_TIMELINE: false,
    });
    expect(env.RIOT_API_KEY).toBeUndefined();
  });

  it('coleta todas as regiões por padrão, com o BR1 primeiro', () => {
    const env = loadWorkerEnv(base);
    expect(env.INGEST_PLATFORMS[0]).toBe('BR1');
    expect(env.INGEST_PLATFORMS).toEqual(expect.arrayContaining(['NA1', 'EUW1', 'KR', 'VN2']));
    expect(env.INGEST_PLATFORMS).toHaveLength(16);
    expect(loadWorkerEnv({ ...base, INGEST_PLATFORMS: 'br1, kr' }).INGEST_PLATFORMS).toEqual([
      'BR1',
      'KR',
    ]);
    expect(() => loadWorkerEnv({ ...base, INGEST_PLATFORMS: 'XX9' })).toThrow();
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
