/**
 * Integração com Postgres real. Roda só com TEST_DATABASE_URL definido
 * (CI e `pnpm --filter @elofy/worker test:int`). O banco é recriado do zero.
 */
import path from 'node:path';
import {
  championStats,
  createDb,
  type Database,
  dataFreshness,
  esportsMatches,
  matches,
  migrateDatabase,
  participants,
  patches,
} from '@elofy/db';
import { type EsportsMatch } from '@elofy/esports';
import { type RiotApi } from '@elofy/riot-client';
import { sql } from 'drizzle-orm';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadWorkerEnv } from '../config/env';
import { type JobContext } from '../jobs/context';
import { type JobMap, type JobName } from '../jobs/definitions';
import { handlers } from '../jobs/handlers';
import {
  lastAggregatedAt,
  lastMatchIngestedAt,
  matchesCollectedPerHour,
} from '../repositories/metrics.repo';
import { fakeMatch, fakeParticipant, fakeTimeline } from '@elofy/riot-client/fixtures';

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('pipeline com Postgres', () => {
  let db: Database;
  const enqueued: { name: JobName; data: unknown; jobId?: string }[] = [];

  const store = new Map(
    ['BR1_1', 'BR1_2', 'BR1_3'].map((id, k) => {
      const participants = Array.from({ length: 10 }, (_, i) =>
        fakeParticipant(i, { win: i < 5 ? k !== 2 : k === 2 }),
      );
      return [id, fakeMatch(id, { participants })];
    }),
  );

  const riot = {
    platform: 'BR1',
    leagueEntries: async () => [
      {
        puuid: 'seed-puuid-1',
        queueType: 'RANKED_SOLO_5x5',
        tier: 'GOLD',
        rank: 'IV',
        leaguePoints: 10,
        wins: 5,
        losses: 4,
      },
    ],
    matchIdsByPuuid: async () => [...store.keys()],
    match: async (id: string) => store.get(id) ?? null,
    timeline: async (id: string) => fakeTimeline(id),
  } as unknown as RiotApi;

  let ctx: JobContext;
  let esportsResult: () => Promise<EsportsMatch[]> = async () => [
    {
      id: 'fake:1',
      source: 'fake',
      league: 'CBLOL',
      tournament: 'CBLOL/2026',
      stage: 'Week 1',
      team1: 'paiN Gaming',
      team2: 'LOUD',
      startsAt: new Date(),
      bestOf: 3,
      team1Score: null,
      team2Score: null,
      winner: null,
    },
  ];
  const run = <N extends JobName>(name: N, data: JobMap[N]) =>
    (handlers[name] as (c: JobContext, d: JobMap[N]) => Promise<unknown>)(ctx, data);

  beforeAll(async () => {
    const admin = createDb(url!, { max: 1 });
    await admin.execute(sql`drop schema if exists public cascade`);
    await admin.execute(sql`drop schema if exists drizzle cascade`);
    await admin.execute(sql`create schema public`);
    await admin.close();
    await migrateDatabase(url!, path.resolve(__dirname, '../../../../packages/db/drizzle'));
    db = createDb(url!);
    ctx = {
      env: loadWorkerEnv({
        DATABASE_URL: url!,
        REDIS_URL: 'redis://localhost:6379',
        INGEST_FETCH_TIMELINE: 'true',
      }),
      db,
      riot,
      ddragon: {} as JobContext['ddragon'],
      esports: {
        name: 'fake',
        attribution: 'Fonte falsa',
        fetchMatches: async () => esportsResult(),
      },
      logger: pino({ level: 'silent' }),
      enqueue: async (name, data, jobId) => {
        enqueued.push({ name, data, ...(jobId ? { jobId } : {}) });
      },
    };
  });

  afterAll(async () => {
    await db?.close();
  });

  it('seed-players grava snapshot e enfileira o jogador', async () => {
    await run('seed-players', {
      queue: 'RANKED_SOLO_5x5',
      tier: 'GOLD',
      division: 'IV',
      playerCap: 10,
    });
    const pm = enqueued.filter((j) => j.name === 'player-matches');
    expect(pm).toHaveLength(1);
    // O id do job vai para logs e para o painel do BullMQ: sem PUUID (issue #60).
    expect(pm[0]?.jobId).toMatch(/^pm:[0-9a-f]{16}:/);
    expect(pm[0]?.jobId).not.toContain('seed-puuid-1');
  });

  it('player-matches enfileira só partidas novas', async () => {
    await run('player-matches', { puuid: 'seed-puuid-1', tier: 'GOLD', queueId: 420, count: 20 });
    const jobs = enqueued.filter((j) => j.name === 'ingest-match');
    expect(jobs.map((j) => j.jobId)).toEqual(['match:BR1_1', 'match:BR1_2', 'match:BR1_3']);
  });

  it('ingest-match grava partida e é idempotente', async () => {
    for (const id of store.keys()) {
      await run('ingest-match', { matchId: id, tier: 'GOLD', queueId: 420, withTimeline: true });
    }
    await expect(
      run('ingest-match', { matchId: 'BR1_1', tier: 'GOLD', queueId: 420, withTimeline: true }),
    ).resolves.toEqual({ skipped: 'exists' });

    const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(matches)) as [
      { n: number },
    ];
    const [{ p }] = (await db.select({ p: sql<number>`count(*)::int` }).from(participants)) as [
      { p: number },
    ];
    expect(n).toBe(3);
    expect(p).toBe(30);
  });

  it('aggregate grava tabelas de leitura com selo e data de atualização', async () => {
    await run('aggregate', {});
    // Cada partição por elo ganha uma "todos os elos" (issue #80): aqui, GOLD e ALL.
    const all = await db.select().from(championStats);
    expect(all.filter((r) => r.tier === 'ALL')).toHaveLength(10);
    const rows = all.filter((r) => r.tier === 'GOLD');
    expect(rows).toHaveLength(10);
    const top = rows.find((r) => r.championId === 100);
    expect(top).toMatchObject({
      patch: '16.21',
      platform: 'BR1',
      tier: 'GOLD',
      role: 'TOP',
      games: 3,
      wins: 2,
      seal: 'baixa',
    });

    // Reagregar substitui, não duplica.
    await run('aggregate', {});
    expect(await db.select().from(championStats)).toHaveLength(20);
    const fresh = (await db.select().from(dataFreshness)).map((f) => f.key).sort();
    expect(fresh).toEqual(['stats:BR1:420:ALL:16.21', 'stats:BR1:420:GOLD:16.21']);
  });

  it('sync-esports grava e atualiza placar; falha da fonte mantém a agenda', async () => {
    await run('sync-esports', {});
    esportsResult = async () => [
      {
        ...(await (async () => (await db.select().from(esportsMatches))[0])())!,
        team1Score: 2,
        team2Score: 1,
        winner: 1,
      } as EsportsMatch,
    ];
    await run('sync-esports', {});
    const rows = await db.select().from(esportsMatches);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ team1Score: 2, winner: 1 });

    esportsResult = async () => {
      throw Object.assign(new Error('schema inesperado'), { retryable: false });
    };
    await expect(run('sync-esports', {})).rejects.toThrow('schema inesperado');
    expect(await db.select().from(esportsMatches)).toHaveLength(1);
  });

  it('sync-esports com limite da fonte (ratelimited, repetível) mantém a agenda e deixa o job tentar de novo', async () => {
    const before = await db.select().from(esportsMatches);
    expect(before.length).toBeGreaterThan(0);

    esportsResult = async () => {
      throw Object.assign(new Error('Leaguepedia: ratelimited'), { retryable: true });
    };
    const failure = await run('sync-esports', {}).catch((e: unknown) => e);
    expect((failure as Error).message).toBe('Leaguepedia: ratelimited');
    // Repetível: o erro NÃO vira UnrecoverableError, então o BullMQ continua tentando.
    expect((failure as Error).name).not.toBe('UnrecoverableError');

    const after = await db.select().from(esportsMatches);
    expect(after).toHaveLength(before.length);
    expect(after).toEqual(before);
  });

  it('janela de patches: partida antiga fica de fora e estatística antiga sai (issue #50)', async () => {
    await db.insert(patches).values([
      { version: '16.22.1', patch: '16.22', position: 0 },
      { version: '16.21.1', patch: '16.21', position: 1 },
      { version: '16.20.1', patch: '16.20', position: 2 },
      { version: '14.22.1', patch: '14.22', position: 40 },
    ]);
    store.set(
      'BR1_OLD',
      fakeMatch('BR1_OLD', {
        gameVersion: '14.22.999.1',
        participants: Array.from({ length: 10 }, (_, i) => fakeParticipant(i)),
      }),
    );
    await expect(
      run('ingest-match', { matchId: 'BR1_OLD', tier: 'GOLD', queueId: 420, withTimeline: false }),
    ).resolves.toEqual({ skipped: 'old_patch' });

    // Estatística de um patch fora da janela (como as que já existiam no banco).
    const [row] = await db.select().from(championStats).limit(1);
    await db.insert(championStats).values({ ...row!, patch: '14.22' });
    await db.insert(dataFreshness).values({ key: 'stats:BR1:420:GOLD:14.22', label: '1 partidas' });

    await run('aggregate', {});
    const left = await db.select({ patch: championStats.patch }).from(championStats);
    expect(new Set(left.map((r) => r.patch))).toEqual(new Set(['16.21']));
    const keys = (await db.select().from(dataFreshness)).map((f) => f.key);
    expect(keys).not.toContain('stats:BR1:420:GOLD:14.22');
    expect(keys).toContain('stats:BR1:420:GOLD:16.21');
  });

  it('métricas: consultas do /metrics no Postgres real (issue #56)', async () => {
    // Depois dos testes acima: 3 partidas BR1 gravadas e uma agregação feita.
    const perHour = await matchesCollectedPerHour(db, new Date(Date.now() - 3_600_000));
    expect(perHour.map((r) => r.platform)).toEqual(['BR1']);
    expect(perHour.reduce((n, r) => n + r.count, 0)).toBeGreaterThanOrEqual(3);
    expect(perHour[0]?.hour.getUTCMinutes()).toBe(0);
    expect(await lastMatchIngestedAt(db)).toBeInstanceOf(Date);
    expect(await lastAggregatedAt(db)).toBeInstanceOf(Date);
    expect(await matchesCollectedPerHour(db, new Date(Date.now() + 3_600_000))).toEqual([]);
  });
});
