import type { TierListRow } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { groupByGrade, sortRows, splitBySample } from './tier-sort';

const row = (
  id: number,
  grade: TierListRow['grade'],
  winRate: number,
  winRateLow: number,
  games = 100,
): TierListRow => ({
  champion: { id, slug: String(id), name: String(id), image: null },
  role: 'MIDDLE',
  grade,
  stats: { games, wins: 0, winRate, winRateLow, winRateHigh: winRate + 0.05, seal: 'media' },
  pickRate: id / 100,
  banRate: 0,
});

describe('sortRows', () => {
  const rows = [
    row(1, 'B', 0.5, 0.45),
    row(2, 'S', 0.55, 0.52),
    row(3, 'S', 0.56, 0.5),
    row(4, '?', 0.7, 0.3),
  ];

  it('nota: S antes, desempate pelo limite inferior de Wilson, "?" por último', () => {
    expect(sortRows(rows, 'grade', true).map((r) => r.champion.id)).toEqual([2, 3, 1, 4]);
  });

  it('win rate crescente', () => {
    expect(sortRows(rows, 'winRate', false).map((r) => r.champion.id)).toEqual([1, 2, 3, 4]);
  });
});

describe('splitBySample', () => {
  it('quem tem nota fica na lista; 100% em 4 jogos vai para a amostra pequena', () => {
    const { graded, small } = splitBySample([
      row(1, 'B', 0.65, 0.45, 23),
      row(2, '?', 1, 0.51, 4),
      row(3, 'D', 0.38, 0.2, 21),
    ]);
    expect(graded.map((r) => r.champion.id)).toEqual([1, 3]);
    expect(small.map((r) => r.champion.id)).toEqual([2]);
  });
});

describe('groupByGrade', () => {
  it('agrupa por nota, ordena pelo limite de Wilson e deixa a amostra pequena de fora', () => {
    const groups = groupByGrade([
      row(1, 'S', 0.55, 0.5),
      row(2, 'S', 0.6, 0.52),
      row(3, 'B', 0.5, 0.45),
      row(4, '?', 1, 0.4, 4),
    ]);
    expect(groups.get('S')?.map((r) => r.champion.id)).toEqual([2, 1]);
    expect(groups.get('B')?.map((r) => r.champion.id)).toEqual([3]);
    expect(groups.has('?')).toBe(false);
  });
});
