import { fakeMatch } from '@elofy/riot-client/fixtures';
import { describe, expect, it } from 'vitest';
import { type Catalog } from '../stats/catalog';
import {
  averageMetrics,
  buildGap,
  mainRole,
  nextTier,
  presentMatch,
  summarizeMatch,
  toRankEntries,
} from './summarize';

const catalog = {
  version: null,
  champion: (id: number) => ({
    id,
    slug: `c${id}`,
    name: `C${id}`,
    title: null,
    tags: [],
    image: null,
  }),
  asset: (kind: string, id: number) => ({ id, name: `${kind}${id}`, image: null }),
} as unknown as Catalog;

describe('summarizeMatch', () => {
  it('resume do ponto de vista do jogador', () => {
    const s = summarizeMatch(fakeMatch('BR1_1'), 'puuid-0', catalog)!;
    expect(s).toMatchObject({
      matchId: 'BR1_1',
      queueId: 420,
      win: true,
      role: 'TOP',
      cs: 160,
      durationSec: 1800,
      remake: false,
      champion: { id: 100 },
    });
    // 5 abates do time × 5 jogadores = 25; (5 + 7) / 25
    expect(s.killParticipation).toBeCloseTo(12 / 25);
    expect(s.items.map((i) => i.id)).toEqual([3006, 3031, 6672, 3340]);
    expect(s.keystone?.id).toBe(8008);
  });

  it('null se o jogador não está na partida', () => {
    expect(summarizeMatch(fakeMatch('BR1_1'), 'outro', catalog)).toBeNull();
  });
});

describe('presentMatch', () => {
  it('lista os dois times e marca quem pediu, sem devolver o puuid', () => {
    const detail = presentMatch(fakeMatch('BR1_9'), 'puuid-0', catalog);
    expect(detail.players).toHaveLength(10);
    expect(detail.players[0]).toMatchObject({ you: true, teamId: 100, cs: 160, win: true });
    expect(detail.players[0]?.items.map((item) => item?.id ?? 0)).toEqual([
      3006, 3031, 0, 6672, 0, 0,
    ]);
    expect(detail.players[0]?.trinket?.id).toBe(3340);
    expect(detail.players[0]?.primaryStyle?.id).toBe(8000);
    expect(detail.players[0]?.secondaryStyle?.id).toBe(8300);
    expect(detail.players[0]?.runes.map((rune) => rune.id)).toEqual([
      8008, 9111, 9104, 8014, 8345, 8304,
    ]);
    expect(detail.players[5]).toMatchObject({ you: false, teamId: 200, win: false });
    expect(JSON.stringify(detail)).not.toContain('puuid');
  });
});

describe('averageMetrics / gap', () => {
  const matches = [1, 2, 3].map((k) => summarizeMatch(fakeMatch(`BR1_${k}`), 'puuid-0', catalog)!);
  const ranks = toRankEntries([
    {
      puuid: 'p',
      queueType: 'RANKED_SOLO_5x5',
      tier: 'GOLD',
      rank: 'II',
      leaguePoints: 40,
      wins: 30,
      losses: 20,
    },
  ]);

  it('médias por minuto', () => {
    const avg = averageMetrics(matches)!;
    expect(avg.games).toBe(3);
    expect(avg.csPerMin).toBeCloseTo((160 * 60) / 1800);
    expect(avg.deaths).toBe(3);
    expect(avg.kda).toBeCloseTo(4);
  });

  it('ignora remakes', () => {
    const remake = summarizeMatch(fakeMatch('R', { duration: 120 }), 'puuid-0', catalog)!;
    expect(averageMetrics([remake])).toBeNull();
  });

  it('elo seguinte e função principal', () => {
    expect(nextTier('GOLD')).toBe('PLATINUM');
    expect(nextTier('CHALLENGER')).toBeNull();
    expect(mainRole(matches)).toBe('TOP');
    expect(ranks[0]?.winRate).toBe(0.6);
  });

  it('monta o gap com a média do elo atual e do próximo', () => {
    const metrics = {
      csPerMin: 6,
      visionPerMin: 0.8,
      deaths: 5,
      killParticipation: 0.5,
      damagePerMin: 600,
    };
    const gap = buildGap(matches, ranks, (tier) => ({
      metrics: tier === 'PLATINUM' ? { ...metrics, csPerMin: 7 } : metrics,
      sample: 100,
    }))!;
    expect(gap).toMatchObject({
      role: 'TOP',
      currentTier: 'GOLD',
      nextTier: 'PLATINUM',
      youGames: 3,
      currentSample: 100,
    });
    expect(gap.next?.csPerMin).toBe(7);
  });

  it('sem ranque Solo/Duo não há gap', () => {
    expect(buildGap(matches, [], () => ({ metrics: null, sample: 0 }))).toBeNull();
  });
});
