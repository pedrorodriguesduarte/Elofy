import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { loadBackendEnv } from './config/env';

const env = loadBackendEnv({
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  CORS_ORIGINS: 'http://localhost:3000',
});

describe('API sem banco', () => {
  const appPromise = buildApp(env);
  afterAll(async () => (await appPromise).close());

  it('responde /health', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', service: 'elofy-backend' });
  });

  it('responde /ready', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: '/ready' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ready', checks: { process: true } });
  });

  it('envia headers de segurança', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toContain('max-age=31536000');
    expect(response.headers['content-security-policy']).toContain("default-src 'none'");
    expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  it('CORS só libera origem da allowlist', async () => {
    const app = await appPromise;
    const ok = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'http://localhost:3000' },
    });
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    const bad = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'https://evil.example' },
    });
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('valida query com Zod e devolve 400 padronizado', async () => {
    const app = await appPromise;
    const response = await app.inject({
      method: 'GET',
      url: '/v1/tier-list?tier=MADEIRA&patch=abc',
    });
    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error).toBe('bad_request');
    expect(body.details.map((d: { path: string }) => d.path)).toEqual(
      expect.arrayContaining(['tier', 'patch']),
    );
  });

  it('meta/overview e as rotas de static validam a query (400 padronizado)', async () => {
    const app = await appPromise;
    const cases: [string, string[]][] = [
      ['/v1/meta/overview?tier=MADEIRA&patch=abc', ['tier', 'patch']],
      ['/v1/meta/overview?queue=ARAM', ['queue']],
      ['/v1/items?locale=fr', ['locale']],
      ['/v1/runes?locale=pt_BR', ['locale']],
      [`/v1/spells?locale=${encodeURIComponent('<script>')}`, ['locale']],
    ];
    for (const [url, paths] of cases) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(400);
      const body = response.json();
      expect(body.error, url).toBe('bad_request');
      expect(
        body.details.map((d: { path: string }) => d.path),
        url,
      ).toEqual(expect.arrayContaining(paths));
    }
  });

  it('rejeita slug com caracteres inválidos (injeção)', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: "/v1/champions/a'%20or%201=1" });
    expect(response.statusCode).toBe(400);
  });

  it('sem banco configurado responde 503', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: '/v1/tier-list' });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({ error: 'unavailable' });
  });

  it('404 padronizado', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: '/nao-existe' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: 'not_found', message: 'Rota não encontrada' });
  });

  it('gera o OpenAPI', async () => {
    const app = await appPromise;
    const response = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(response.statusCode).toBe(200);
    const spec = response.json();
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining(['/v1/tier-list', '/v1/champions/{slug}', '/v1/meta/filters']),
    );
  });
});
