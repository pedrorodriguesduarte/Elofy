import { describe, expect, it, vi } from 'vitest';
import { isConnectError, resolveViaDoh } from './resilient-fetch';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('resolveViaDoh', () => {
  it('lê os registros A e ignora o CNAME', async () => {
    const fetchImpl = vi.fn(async () =>
      json({
        Answer: [
          { type: 5, data: 'd2mb2l2ls1y7ht.cloudfront.net.' },
          { type: 1, data: '108.158.181.47' },
        ],
      }),
    );
    await expect(
      resolveViaDoh('ddragon.leagueoflegends.com', fetchImpl as unknown as typeof fetch),
    ).resolves.toEqual(['108.158.181.47']);
    expect(String((fetchImpl.mock.calls[0] as unknown as [string])[0])).toContain(
      'cloudflare-dns.com',
    );
  });

  it('cai para o segundo resolvedor se o primeiro falhar', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValueOnce(json({ Answer: [{ type: 1, data: '1.2.3.4' }] }));
    await expect(resolveViaDoh('h', fetchImpl as unknown as typeof fetch)).resolves.toEqual([
      '1.2.3.4',
    ]);
    expect(String((fetchImpl.mock.calls[1] as unknown as [string])[0])).toContain('dns.google');
  });
});

describe('isConnectError', () => {
  it('reconhece timeout de conexão do fetch', () => {
    expect(
      isConnectError(
        Object.assign(new TypeError('fetch failed'), {
          cause: { code: 'UND_ERR_CONNECT_TIMEOUT' },
        }),
      ),
    ).toBe(true);
    expect(isConnectError(new Error('HTTP 500'))).toBe(false);
  });
});
