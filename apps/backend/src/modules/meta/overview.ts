import {
  comparePatchDesc,
  type Grade,
  gradeTierList,
  type OverviewResponse,
  type OverviewRow,
  type Role,
  ROLES,
  roleSchema,
} from '@elofy/shared';
import { toStat } from '../champions/builds';

/** Linha de champion_stats (só os campos usados). */
export type StatRow = {
  role: string;
  championId: number;
  games: number;
  wins: number;
  winRate: number;
  winRateLow: number;
  winRateHigh: number;
  seal: string;
  pickRate: number;
  banRate: number;
};

type ChampionLookup = (id: number) => {
  id: number;
  slug: string;
  name: string;
  image: string | null;
};

/** Amostra mínima para entrar nos rankings de "forte" e "subiu/caiu". */
export const OVERVIEW_MIN_GAMES = 20;
export const OVERVIEW_LIMIT = 10;

/** Patch imediatamente anterior entre os disponíveis. */
export function previousPatchOf(patch: string, available: string[]): string | null {
  return (
    [...new Set(available)].sort(comparePatchDesc).find((p) => comparePatchDesc(p, patch) > 0) ??
    null
  );
}

export function buildOverview(
  rows: StatRow[],
  previousRows: StatRow[],
  champion: ChampionLookup,
): Omit<OverviewResponse, 'partition' | 'previousPatch'> {
  const valid = rows.filter((r) => roleSchema.safeParse(r.role).success);

  // Nota calculada dentro de cada função (como na tier list).
  const grades = new Map<string, Grade>();
  for (const role of ROLES) {
    const list = valid.filter((r) => r.role === role);
    const g = gradeTierList(
      list.map((r) => ({
        key: `${r.role}|${r.championId}`,
        winRateLow: r.winRateLow,
        games: r.games,
        pickRate: r.pickRate,
      })),
    );
    for (const [k, v] of g) grades.set(k, v);
  }

  const prev = new Map(previousRows.map((r) => [`${r.role}|${r.championId}`, r]));
  const toRow = (r: StatRow, withRole = true): OverviewRow => {
    const before = prev.get(`${r.role}|${r.championId}`);
    const comparable =
      before && before.games >= OVERVIEW_MIN_GAMES && r.games >= OVERVIEW_MIN_GAMES;
    const c = champion(r.championId);
    return {
      champion: { id: c.id, slug: c.slug, name: c.name, image: c.image },
      role: withRole ? (r.role as Role) : null,
      grade: grades.get(`${r.role}|${r.championId}`) ?? '?',
      stats: toStat(r),
      pickRate: r.pickRate,
      banRate: r.banRate,
      delta: comparable ? r.winRate - before.winRate : null,
    };
  };

  const enough = valid.filter((r) => r.games >= OVERVIEW_MIN_GAMES);

  // Banimento é por campeão (não por função): uma linha por campeão, a da função mais jogada.
  const mainRow = new Map<number, StatRow>();
  for (const r of valid) {
    const cur = mainRow.get(r.championId);
    if (!cur || r.games > cur.games) mainRow.set(r.championId, r);
  }

  const withDelta = enough.map((r) => toRow(r)).filter((r) => r.delta !== null);

  return {
    strongest: [...enough]
      .sort((a, b) => b.winRateLow - a.winRateLow)
      .slice(0, OVERVIEW_LIMIT)
      .map((r) => toRow(r)),
    mostPicked: [...valid]
      .sort((a, b) => b.pickRate - a.pickRate)
      .slice(0, OVERVIEW_LIMIT)
      .map((r) => toRow(r)),
    mostBanned: [...mainRow.values()]
      .filter((r) => r.banRate > 0)
      .sort((a, b) => b.banRate - a.banRate)
      .slice(0, OVERVIEW_LIMIT)
      .map((r) => toRow(r, false)),
    byRole: ROLES.map((role) => ({
      role,
      rows: enough
        .filter((r) => r.role === role)
        .sort((a, b) => b.winRateLow - a.winRateLow)
        .slice(0, 5)
        .map((r) => toRow(r)),
    })),
    risers: [...withDelta]
      .sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))
      .filter((r) => (r.delta ?? 0) > 0)
      .slice(0, 5),
    fallers: [...withDelta]
      .sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0))
      .filter((r) => (r.delta ?? 0) < 0)
      .slice(0, 5),
  };
}
