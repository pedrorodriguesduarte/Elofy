import type { Matchup } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { splitMatchups } from './matchups';

const m = (id: number, winRate: number, games: number): Matchup => ({
  opponent: { id, slug: String(id), name: String(id), image: null },
  stats: { games, wins: 0, winRate, winRateLow: 0, winRateHigh: 1, seal: 'baixa' },
});

describe('splitMatchups', () => {
  it('ignora amostra pequena e ordena', () => {
    const { best, worst } = splitMatchups(
      [m(1, 0.6, 50), m(2, 0.4, 50), m(3, 0.9, 2), m(4, 0.5, 50)],
      10,
      2,
    );
    expect(best.map((x) => x.opponent.id)).toEqual([1, 4]);
    expect(worst.map((x) => x.opponent.id)).toEqual([2, 4]);
  });
});
