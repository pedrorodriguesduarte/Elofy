import { describe, expect, it } from 'vitest';
import { presentProGames } from './pro';

const row = {
  id: 'leaguepedia:g:Envvy',
  gameId: 'g',
  player: 'Envvy (player)',
  champion: "Kai'Sa",
  championKey: 'kaisa',
  role: 'BOTTOM',
  team: 'LOUD',
  opponentTeam: 'paiN Gaming',
  opponentChampion: 'Akali',
  kills: 7,
  deaths: 2,
  assists: 5,
  win: true,
  items: "Doran's Blade;Kraken Slayer",
  trinket: null,
  keystone: 'Press the Attack',
  playedAt: new Date('2026-11-06T18:00:00.000Z'),
  lengthSeconds: 1934,
  league: 'CBLOL',
  tournament: 'CBLOL/2026',
  syncedAt: new Date('2026-11-06T19:00:00.000Z'),
};

describe('presentProGames', () => {
  it('resume a amostra e não inventa ícone que o catálogo não tem', () => {
    const body = presentProGames(
      [
        row,
        {
          ...row,
          id: '2',
          win: false,
          kills: 1,
          deaths: 4,
          assists: 1,
          keystone: 'Press the Attack',
          items: 'Kraken Slayer',
        },
      ],
      new Date('2026-11-06T19:00:00.000Z'),
      (kind, name) =>
        kind === 'champion' && name === 'Akali'
          ? { name: 'Akali', image: null, slug: 'Akali' }
          : { name, image: null, slug: null },
    );
    expect(body.sample).toBe(2);
    expect(body.stats).toMatchObject({ games: 2, wins: 1, seal: 'baixa' });
    expect(body.games[0]).toMatchObject({
      player: 'Envvy',
      region: 'BR',
      role: 'BOTTOM',
      opponent: { name: 'Akali', slug: 'Akali' },
    });
    expect(body.keystone).toEqual({ name: 'Press the Attack', image: null });
    expect(body.commonItems.map((item) => item.name)).toContain('Kraken Slayer');
    expect(body.attribution).toContain('Leaguepedia');
  });
});
