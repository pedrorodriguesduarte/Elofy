import { describe, expect, it, vi } from 'vitest';
import { createLeaguepediaSource, parseUtc, toMatch } from './leaguepedia';

const row = (over: Record<string, string | null> = {}) => ({
  title: {
    MatchId: 'CBLOL/2026 Season/Split 2_Week 1_1',
    Team1: 'paiN Gaming',
    Team2: 'LOUD',
    DateTimeUTC: '2026-11-08 18:00:00',
    OverviewPage: 'CBLOL/2026 Season/Split 2',
    Tab: 'Week 1',
    BestOf: '3',
    Team1Score: '2',
    Team2Score: '1',
    Winner: '1',
    ...over,
  },
});

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

describe('Leaguepedia', () => {
  it('converte data UTC sem fuso', () => {
    expect(parseUtc('2026-11-08 18:00:00')?.toISOString()).toBe('2026-11-08T18:00:00.000Z');
    expect(parseUtc('ontem')).toBeNull();
  });

  it('mapeia linha para partida e liga', () => {
    expect(toMatch(row().title)).toMatchObject({
      id: 'leaguepedia:CBLOL/2026 Season/Split 2_Week 1_1',
      league: 'CBLOL',
      team1: 'paiN Gaming',
      bestOf: 3,
      winner: 1,
      stage: 'Week 1',
    });
    expect(toMatch(row({ OverviewPage: '2026 Mid-Season Invitational' }).title)?.league).toBe(
      'MSI',
    );
    expect(toMatch(row({ OverviewPage: 'Liga Qualquer/2026' }).title)).toBeNull();
    expect(toMatch(row({ Winner: null, Team1Score: '', Team1: '' }).title)).toMatchObject({
      winner: null,
      team1Score: null,
      team1: 'TBD',
    });
  });

  it('pagina, espera entre páginas e manda User-Agent', async () => {
    const full = Array.from({ length: 500 }, (_, i) => row({ MatchId: `m${i}` }));
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json({ cargoquery: full }))
      .mockResolvedValueOnce(json({ cargoquery: [row({ MatchId: 'last' })] }));
    const sleep = vi.fn(async () => {});
    const source = createLeaguepediaSource({ userAgent: 'ElofyTest/1.0', fetchImpl, sleep });
    const matches = await source.fetchMatches({
      from: new Date('2026-11-01T00:00:00Z'),
      to: new Date('2026-11-30T00:00:00Z'),
    });
    expect(matches).toHaveLength(501);
    expect(sleep).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as [URL, RequestInit];
    expect(url.host).toBe('lol.fandom.com');
    expect(url.searchParams.get('where')).toBe(
      'DateTime_UTC >= "2026-11-01 00:00:00" AND DateTime_UTC <= "2026-11-30 00:00:00"',
    );
    expect((init.headers as Record<string, string>)['User-Agent']).toBe('ElofyTest/1.0');
  });

  it('erro de limite é marcado como repetível', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(json({ error: { code: 'ratelimited', info: 'x' } }));
    const source = createLeaguepediaSource({ userAgent: 'x', fetchImpl });
    await expect(source.fetchMatches({ from: new Date(), to: new Date() })).rejects.toMatchObject({
      retryable: true,
    });
  });

  it('schema diferente falha sem repetir (para o fallback valer)', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json({ cargoquery: [{ title: { Foo: 'bar' } }] }));
    const source = createLeaguepediaSource({ userAgent: 'x', fetchImpl });
    await expect(source.fetchMatches({ from: new Date(), to: new Date() })).rejects.toMatchObject({
      retryable: false,
    });
  });
});
