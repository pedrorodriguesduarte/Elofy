import { describe, expect, it, vi } from 'vitest';
import {
  fetchLeaguepediaProGames,
  lookupKey,
  pairOpponents,
  parseGameLength,
  proPlayerLabel,
  type ProPlayerGame,
} from './index';

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

const title = (over: Record<string, string | null> = {}) => ({
  title: {
    Link: 'Envvy',
    Champion: "Kai'Sa",
    Kills: '7',
    Deaths: '3',
    Assists: '8',
    Items: "Doran's Blade;Kraken Slayer",
    Trinket: 'Farsight Alteration',
    KeystoneRune: 'Press the Attack',
    Team: 'LOUD',
    TeamVs: 'paiN Gaming',
    Role: 'Bot',
    PlayerWin: 'Yes',
    GameId: 'game-1',
    OverviewPage: 'CBLOL/2026 Season/Split 2',
    DateTimeUTC: '2026-11-06 18:00:00',
    Gamelength: '32:14',
    ...over,
  },
});

describe('placar profissional', () => {
  it('normaliza nome e duração', () => {
    expect(lookupKey("Kai'Sa")).toBe('kaisa');
    expect(lookupKey('Lee Sin')).toBe('leesin');
    expect(proPlayerLabel('TitaN (player)')).toBe('TitaN');
    expect(parseGameLength('32:14')).toBe(32 * 60 + 14);
    expect(parseGameLength('1:02:03')).toBe(3600 + 120 + 3);
    expect(parseGameLength('longo')).toBeNull();
  });

  it('casa o adversário da mesma rota e ignora grupo incompleto', () => {
    const base = {
      gameId: 'g',
      championKey: 'a',
      team: 'A',
      opponentTeam: 'B',
      opponentChampion: null,
      kills: 1,
      deaths: 1,
      assists: 1,
      win: true,
      items: [],
      trinket: null,
      keystone: null,
      playedAt: new Date('2026-11-06T18:00:00Z'),
      lengthSeconds: 1800,
      league: 'CBLOL' as const,
      tournament: 'CBLOL',
    };
    const games: ProPlayerGame[] = [
      { ...base, id: '1', player: 'A', champion: 'Akali', role: 'MIDDLE' },
      { ...base, id: '2', player: 'B', champion: 'Ahri', role: 'MIDDLE', win: false },
      { ...base, id: '3', player: 'C', champion: 'Lee Sin', role: 'JUNGLE' },
    ];
    const paired = pairOpponents(games);
    expect(paired.find((g) => g.id === '1')?.opponentChampion).toBe('Ahri');
    expect(paired.find((g) => g.id === '2')?.opponentChampion).toBe('Akali');
    expect(paired.find((g) => g.id === '3')?.opponentChampion).toBeNull();
  });

  it('lê o placar, ignora função desconhecida e não manda texto de fora no where', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      json({
        cargoquery: [
          title(),
          title({ Link: 'Outro', Role: 'Coach', GameId: 'game-2' }),
          title({
            Link: 'Ayel',
            Champion: 'Akali',
            Role: 'Mid',
            Team: 'paiN Gaming',
            TeamVs: 'LOUD',
            PlayerWin: 'No',
            GameId: 'game-1',
          }),
        ],
      }),
    );
    const games = await fetchLeaguepediaProGames(
      { from: new Date('2026-10-01T00:00:00Z'), to: new Date('2026-11-07T00:00:00Z') },
      { userAgent: 'ElofyTest/1.0', fetchImpl, maxPages: 1 },
    );
    expect(games).toHaveLength(2);
    const kaisa = games.find((g) => g.player === 'Envvy');
    expect(kaisa).toMatchObject({
      championKey: 'kaisa',
      role: 'BOTTOM',
      league: 'CBLOL',
      win: true,
      kills: 7,
      items: ["Doran's Blade", 'Kraken Slayer'],
      lengthSeconds: 1934,
      keystone: 'Press the Attack',
    });
    const called = String(fetchImpl.mock.calls[0]?.[0]);
    expect(called).toContain('lol.fandom.com');
    expect(called).toContain('ScoreboardPlayers');
    expect(called).not.toContain('Coach');
    expect(called).toContain('2026-10-01');
    expect(called).not.toContain('Kai');
  });

  it('trata ratelimited como erro repetível e não devolve linha', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(json({ error: { code: 'ratelimited', info: 'wait' } }));
    await expect(
      fetchLeaguepediaProGames(
        { from: new Date('2026-11-01T00:00:00Z'), to: new Date('2026-11-07T00:00:00Z') },
        { userAgent: 'x', fetchImpl, maxPages: 1 },
      ),
    ).rejects.toMatchObject({ retryable: true });
  });
});
