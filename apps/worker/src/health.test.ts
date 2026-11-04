import { afterAll, describe, expect, it } from 'vitest';
import { startWorkerHealthServer } from './health';

describe('worker health server', () => {
  const server = startWorkerHealthServer(0);
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('porta dinâmica indisponível');
  }
  const base = `http://127.0.0.1:${address.port}`;

  afterAll(() => {
    server.close();
  });

  it('responde /health', async () => {
    const response = await fetch(`${base}/health`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      status: 'ok',
      service: 'elofy-worker',
    });
  });
});

describe('worker ready', () => {
  it('responde 503 quando uma dependência cai', async () => {
    const server = startWorkerHealthServer(0, async () => ({ redis: false }));
    await new Promise((r) => server.once('listening', r));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('sem porta');
    const response = await fetch(`http://127.0.0.1:${address.port}/ready`);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      status: 'not_ready',
      checks: { redis: false },
    });
    server.close();
  });
});
