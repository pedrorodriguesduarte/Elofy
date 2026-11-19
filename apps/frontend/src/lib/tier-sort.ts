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

/**
 * Separa quem tem nota (amostra mínima da `grade.ts`) de quem tem amostra pequena ("?").
 * A amostra pequena não some: vai para uma seção recolhida, para não parecer recomendação
 * (100% de vitória em 4 jogos no topo; issue #76).
 */
export function splitBySample(rows: TierListRow[]): {
  graded: TierListRow[];
  small: TierListRow[];
} {
  return {
    graded: rows.filter((r) => r.grade !== '?'),
    small: rows.filter((r) => r.grade === '?'),
  };
}

/** Notas da grade, da melhor para a pior. "?" (amostra pequena) fica fora da grade. */
export const TIER_GRADES = ['S', 'A', 'B', 'C', 'D'] as const;

/** Agrupa por nota; dentro da nota, o limite inferior de Wilson decide a ordem. */
export function groupByGrade(rows: TierListRow[]): Map<string, TierListRow[]> {
  const groups = new Map<string, TierListRow[]>();
  for (const row of [...rows].sort((a, b) => b.stats.winRateLow - a.stats.winRateLow)) {
    if (row.grade === '?') continue;
    groups.set(row.grade, [...(groups.get(row.grade) ?? []), row]);
  }
  return groups;
}
