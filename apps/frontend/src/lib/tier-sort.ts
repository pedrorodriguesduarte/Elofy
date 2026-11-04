import type { TierListRow } from '@elofy/shared';

export type SortKey = 'grade' | 'winRate' | 'pickRate' | 'banRate' | 'games';
const GRADE_ORDER: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, D: 4, '?': 5 };

export function sortRows(rows: TierListRow[], key: SortKey, desc: boolean): TierListRow[] {
  const value = (r: TierListRow): number => {
    switch (key) {
      case 'grade':
        return -(GRADE_ORDER[r.grade] ?? 5) * 10 + r.stats.winRateLow; // S primeiro, desempate por Wilson
      case 'winRate':
        return r.stats.winRate;
      case 'pickRate':
        return r.pickRate;
      case 'banRate':
        return r.banRate;
      case 'games':
        return r.stats.games;
    }
  };
  return [...rows].sort((a, b) => (desc ? value(b) - value(a) : value(a) - value(b)));
}
