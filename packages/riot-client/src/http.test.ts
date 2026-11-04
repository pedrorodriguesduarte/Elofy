import { describe, expect, it, vi } from 'vitest';
import { RiotApiError } from './errors';
import { RiotHttp } from './http';
import { fakeClock } from './test-utils';

const req = { host: 'br1.api.riotgames.com', path: '/x', method: 'm' };

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function setup(responses: (Response | Error)[]) {
  const clock = fakeClock();
  const fetchImpl = vi.fn(async () => {
    const next = responses.shift();
    if (!next) throw new Error('sem resposta');
    if (next instanceof Error) throw next;
    return next;
  });
  const events: unknown[] = [];
  const http = new RiotHttp({
    apiKey: 'test-key',
    appLimits: [{ max: 100, windowMs: 1000 }],
    fetchImpl: fetchImpl as unknown as typeof fetch,
    clock,
    random: () => 0,
    onEvent: (e) => events.push(e),
  });
  return { http, fetchImpl, clock, events };
}

describe('RiotHttp', () => {
  it('envia a chave no header X-Riot-Token e devolve o JSON', async () => {
    const { http, fetchImpl } = setup([json(200, { ok: true })]);
    await expect(http.get({ ...req, query: { a: 1, b: undefined } })).resolves.toEqual({
      ok: true,
    });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe('https://br1.api.riotgames.com/x?a=1');
    expect((init.headers as Record<string, string>)['X-Riot-Token']).toBe('test-key');
  });

  it('respeita Retry-After no 429 e tenta de novo', async () => {
    const { http, clock, events } = setup([
      json(429, {}, { 'retry-after': '5', 'x-rate-limit-type': 'application' }),
      json(200, [1]),
    ]);
    await expect(http.get(req)).resolves.toEqual([1]);
    expect(clock.time()).toBe(5000);
    expect(events[0]).toMatchObject({ type: 'rate_limited', retryAfterMs: 5000 });
  });

  it('usa backoff exponencial em 5xx', async () => {
    const { http, clock } = setup([json(503, {}), json(503, {}), json(200, 'ok')]);
    await expect(http.get(req)).resolves.toBe('ok');
    expect(clock.sleeps).toEqual([500, 1000]);
  });

  it('desiste depois do máximo de tentativas', async () => {
    const { http } = setup(Array.from({ length: 6 }, () => json(500, {})));
    await expect(http.get(req)).rejects.toMatchObject({ status: 500, retryable: true });
  });

  it('devolve null em 404', async () => {
    const { http } = setup([json(404, {})]);
    await expect(http.get(req)).resolves.toBeNull();
  });

  it('não repete em 403 (chave inválida/expirada)', async () => {
    const { http, fetchImpl } = setup([json(403, {})]);
    await expect(http.get(req)).rejects.toBeInstanceOf(RiotApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('bloqueia host fora da allowlist (anti-SSRF)', async () => {
    const { http, fetchImpl } = setup([]);
    await expect(http.get({ ...req, host: 'evil.example.com' })).rejects.toThrow(/anti-SSRF/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
