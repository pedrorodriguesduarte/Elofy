import { RiotHttp } from '@elofy/riot-client';
import { fakeMatch } from '@elofy/riot-client/fixtures';
import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../app';
import { loadBackendEnv } from '../../config/env';
import { noopCache } from '../../lib/cache';

const env = loadBackendEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Riot falsa: responde por host + caminho, como a API real. */
const calls: string[] = [];
const idQueries: URLSearchParams[] = [];
const fakeRiot: typeof fetch = async (input) => {
  const url = new URL(String(input));
  calls.push(`${url.host}${url.pathname}`);
  if (url.pathname.endsWith('/ids')) idQueries.push(url.searchParams);
  const path = url.pathname;
  if (
    url.host === 'americas.api.riotgames.com' &&
    path.startsWith('/riot/account/v1/accounts/by-riot-id/')
  ) {
    return path.endsWith('/Ninguem/BR1')
      ? json({}, 404)
      : json({ puuid: 'puuid-0', gameName: 'Jogador0', tagLine: 'BR1' });
  }
  if (
    url.host === 'br1.api.riotgames.com' &&
    path.startsWith('/lol/summoner/v4/summoners/by-puuid/')
  ) {
    return json({ puuid: 'puuid-0', profileIconId: 29, summonerLevel: 321 });
  }
  if (url.host === 'br1.api.riotgames.com' && path.startsWith('/lol/league/v4/entries/by-puuid/')) {
    return json([
      {
        puuid: 'puuid-0',
        queueType: 'RANKED_SOLO_5x5',
        tier: 'GOLD',
        rank: 'II',
        leaguePoints: 40,
        wins: 30,
        losses: 20,
      },
    ]);
  }
  if (url.host === 'americas.api.riotgames.com' && path.endsWith('/ids'))
    return json(['BR1_2', 'BR1_1']);
  if (url.host === 'americas.api.riotgames.com' && path.startsWith('/lol/match/v5/matches/')) {
    return json(fakeMatch(decodeURIComponent(path.split('/').pop()!)));
  }
  return json({}, 404);
};

describe('/v1/summoner', () => {
  const riotHttp = new RiotHttp({
    apiKey: 'k',
    appLimits: [{ max: 100, windowMs: 1000 }],
    fetchImpl: fakeRiot,
  });
  const appPromise = buildApp(env, { db: null, cache: noopCache, riotHttp });
  const noKey = buildApp(env);
  afterAll(async () => {
    await (await appPromise).close();
    await (await noKey).close();
  });

  it('busca conta, invocador, ranques e partidas nos hosts certos', async () => {
    const app = await appPromise;
    const res = await app.inject(`/v1/summoner?riotId=${encodeURIComponent('Jogador0#BR1')}`);
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.account).toEqual({ gameName: 'Jogador0', tagLine: 'BR1', platform: 'BR1' });
    expect(body.profile.level).toBe(321);
    expect(body.ranks[0]).toMatchObject({ tier: 'GOLD', division: 'II', winRate: 0.6 });
    expect(body.matches.map((m: { matchId: string }) => m.matchId)).toHaveLength(2);
    expect(body.averages.games).toBe(2);
    expect(body.gap).toBeNull(); // sem banco, sem amostra para comparar
    expect(calls).toEqual(
      expect.arrayContaining([
        'americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/Jogador0/BR1',
        'br1.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/puuid-0',
        'americas.api.riotgames.com/lol/match/v5/matches/BR1_1',
      ]),
    );
  });

  it('pagina o histórico com start; médias e gap só na primeira página', async () => {
    const app = await appPromise;
    const id = encodeURIComponent('Jogador0#BR1');
    const first = (await app.inject(`/v1/summoner?riotId=${id}&count=2`)).json();
    expect(first.page).toEqual({ start: 0, count: 2, hasMore: true });
    expect(first.averages.games).toBe(2);

    const older = (await app.inject(`/v1/summoner?riotId=${id}&count=2&start=2`)).json();
    expect(idQueries.at(-1)?.get('start')).toBe('2');
    expect(idQueries.at(-1)?.get('count')).toBe('2');
    expect(older.page).toEqual({ start: 2, count: 2, hasMore: true });
    expect(older.matches).toHaveLength(2);
    expect(older.averages).toBeNull();
    expect(older.gap).toBeNull();

    // A Riot devolveu 2 ids para count=10: não há próxima página.
    const short = (await app.inject(`/v1/summoner?riotId=${id}&count=10`)).json();
    expect(short.page.hasMore).toBe(false);
  });

  it('start inválido → 400', async () => {
    const app = await appPromise;
    const id = encodeURIComponent('Jogador0#BR1');
    for (const start of ['-1', '201', 'abc']) {
      expect((await app.inject(`/v1/summoner?riotId=${id}&start=${start}`)).statusCode).toBe(400);
    }
  });

  it('Riot ID inexistente → 404', async () => {
    const res = await (
      await appPromise
    ).inject(`/v1/summoner?riotId=${encodeURIComponent('Ninguem#BR1')}`);
    expect(res.statusCode).toBe(404);
  });

  it('Riot ID mal formatado → 400', async () => {
    const res = await (await appPromise).inject('/v1/summoner?riotId=semtag');
    expect(res.statusCode).toBe(400);
  });

  it('sem chave da Riot → 503', async () => {
    const res = await (
      await noKey
    ).inject(`/v1/summoner?riotId=${encodeURIComponent('Jogador0#BR1')}`);
    expect(res.statusCode).toBe(503);
  });
});
