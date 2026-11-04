import { describe, expect, it, vi } from 'vitest';
import { createElofyApiClient, ElofyApiError, toQueryString } from './index';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('toQueryString', () => {
  it('ignora vazios', () => {
    expect(toQueryString({ a: 'x', b: undefined, c: '', d: null, e: 2 })).toBe('?a=x&e=2');
    expect(toQueryString({})).toBe('');
  });
});

describe('createElofyApiClient', () => {
  it('monta URL, valida resposta e repassa opções do Next', async () => {
    const fetchImpl = vi.fn(async () => json(200, { partition: null, rows: [] }));
    const api = createElofyApiClient({
      baseUrl: 'http://api:4000/',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(
      api.getTierList({ role: 'MIDDLE' }, { next: { revalidate: 60 } }),
    ).resolves.toEqual({ partition: null, rows: [] });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, { next: unknown }];
    expect(url).toBe('http://api:4000/v1/tier-list?role=MIDDLE');
    expect(init.next).toEqual({ revalidate: 60 });
  });

  it('codifica o slug', async () => {
    const fetchImpl = vi.fn(async () => json(404, { error: 'not_found', message: 'x' }));
    const api = createElofyApiClient({
      baseUrl: 'http://api',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(api.getChampion('a/b')).rejects.toMatchObject({ status: 404, code: 'not_found' });
    expect((fetchImpl.mock.calls[0] as unknown as [string])[0]).toBe(
      'http://api/v1/champions/a%2Fb',
    );
  });

  it('erro com corpo fora do padrão', async () => {
    const fetchImpl = vi.fn(async () => new Response('boom', { status: 502 }));
    const api = createElofyApiClient({
      baseUrl: 'http://api',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(api.getMetaFilters()).rejects.toBeInstanceOf(ElofyApiError);
  });

  it('rejeita resposta fora do contrato', async () => {
    const fetchImpl = vi.fn(async () => json(200, { rows: 'x' }));
    const api = createElofyApiClient({
      baseUrl: 'http://api',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(api.getTierList()).rejects.toThrow();
  });
});
