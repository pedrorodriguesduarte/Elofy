export const GRADES = ['S', 'A', 'B', 'C', 'D'] as const;
export type Grade = (typeof GRADES)[number] | '?';

export type GradeInput = { key: string; winRateLow: number; games: number; pickRate: number };

/** Corte cumulativo por percentil (S = top 10%, A = próximos 20%, ...). */
const CUTS: [Grade, number][] = [
  ['S', 0.1],
  ['A', 0.3],
  ['B', 0.7],
  ['C', 0.9],
  ['D', 1],
];

/**
 * Nota da tier list (regra do Elofy, documentada em docs/data-model.md).
 * Ordena pelo limite inferior de Wilson: campeão com amostra pequena não sobe
 * só por sorte. Abaixo da amostra mínima, a nota é "?".
 */
export function gradeTierList(
  rows: GradeInput[],
  opts: { minGames?: number; minPickRate?: number } = {},
): Map<string, Grade> {
  const minGames = opts.minGames ?? 20;
  const minPickRate = opts.minPickRate ?? 0.005;
  const result = new Map<string, Grade>();
  const eligible = rows
    .filter((r) => r.games >= minGames && r.pickRate >= minPickRate)
    .sort((a, b) => b.winRateLow - a.winRateLow);

  eligible.forEach((row, index) => {
    const percentile = (index + 1) / eligible.length;
    const grade = CUTS.find(([, cut]) => percentile <= cut)?.[0] ?? 'D';
    result.set(row.key, grade);
  });
  for (const r of rows) if (!result.has(r.key)) result.set(r.key, '?');
  return result;
}
