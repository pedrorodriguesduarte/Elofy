import { workerMetricsResponseSchema } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { startWorkerHealthServer } from './health';
import { MetricsRegistry } from './metrics';

describe('MetricsRegistry', () => {
  it('conta 429 e só 401/403 como falha de chave', () => {
    let t = new Date('2026-11-13T10:00:00Z');
    const registry = new MetricsRegistry(() => t);
    registry.onRiotEvent({
      type: 'rate_limited',
      host: 'br1.api.riotgames.com',
      method: 'm',
      retryAfterMs: 1000,
      limitType: 'application',
    });
    registry.onRiotEvent({
      type: 'retry',
      host: 'br1.api.riotgames.com',
      method: 'm',
      attempt: 1,
      delayMs: 10,
      reason: 'network',
    });
    registry.recordRiotStatus(400);
    registry.recordRiotStatus(500);
    expect(registry.riot).toMatchObject({ rateLimited429: 1, authFailures: 0 });
    t = new Date('2026-11-13T10:05:00Z');
    registry.recordRiotStatus(403);
    expect(registry.riot).toMatchObject({
      authFailures: 1,
      lastAuthFailureStatus: 403,
      lastAuthFailureAt: t,
    });
  });

  it('guarda só as últimas amostras da fila', () => {
    const registry = new MetricsRegistry();
    for (let i = 0; i < 100; i++) registry.sampleQueue(i);
    expect(registry.queueHistory).toHaveLength(60);
    expect(registry.queueHistory.at(-1)).toBe(99);
  });
});

describe('GET /metrics do worker', () => {
  const body = workerMetricsResponseSchema.parse({
    service: 'elofy-worker',
    timestamp: '2026-11-13T12:00:00.000Z',
    uptimeSeconds: 10,
    matchesCollected: {
      byPlatformHour: [{ platform: 'BR1', hour: '2026-11-13T11:00:00.000Z', count: 12 }],
      lastIngestedAt: '2026-11-13T11:30:00.000Z',
    },
    riot: {
      rateLimited429: 2,
      authFailures: 0,
      lastAuthFailureAt: null,
      lastAuthFailureStatus: null,
    },
    queue: { waiting: 3, active: 1, delayed: 0, failed: 0 },
    aggregation: { lastAggregatedAt: '2026-11-13T11:45:00.000Z', ageSeconds: 900 },
    alerts: [],
  });

  async function start(provider?: Parameters<typeof startWorkerHealthServer>[2]) {
    const server = startWorkerHealthServer(0, undefined, provider);
    await new Promise((r) => server.once('listening', r));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('sem porta');
    return { server, base: `http://127.0.0.1:${address.port}` };
  }

  it('devolve o corpo validado', async () => {
    const { server, base } = await start(async () => body);
    const response = await fetch(`${base}/metrics`);
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(workerMetricsResponseSchema.parse(json)).toEqual(body);
    server.close();
  });

  it('é somente leitura: POST não é atendido', async () => {
    const { server, base } = await start(async () => body);
    expect((await fetch(`${base}/metrics`, { method: 'POST' })).status).toBe(404);
    server.close();
  });

  it('falha do provedor vira 503 sem vazar o motivo', async () => {
    const { server, base } = await start(async () => {
      throw new Error('postgres://user:senha@host/db');
    });
    const response = await fetch(`${base}/metrics`);
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('senha');
    server.close();
  });

  it('sem provedor a rota não existe', async () => {
    const { server, base } = await start();
    expect((await fetch(`${base}/metrics`)).status).toBe(404);
    server.close();
  });
});

describe('disjuntor da chave', () => {
  it('liga num 401 e desliga depois da janela', () => {
    let now = new Date('2026-11-13T12:00:00Z');
    const registry = new MetricsRegistry(() => now);
    expect(registry.keyRejectedWithin(15 * 60_000)).toBe(false);
    registry.recordRiotStatus(429);
    expect(registry.keyRejectedWithin(15 * 60_000)).toBe(false);
    registry.recordRiotStatus(401);
    expect(registry.keyRejectedWithin(15 * 60_000)).toBe(true);
    now = new Date('2026-11-13T12:16:00Z');
    expect(registry.keyRejectedWithin(15 * 60_000)).toBe(false);
  });
});
