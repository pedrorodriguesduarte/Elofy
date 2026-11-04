import { type z } from 'zod';
import { type Database } from '@elofy/db';
import {
  type AppLocale,
  type Grade,
  gradeTierList,
  type Role,
  roleSchema,
  type tierListQuerySchema,
  type TierListResponse,
  type TierListRow,
} from '@elofy/shared';
import { toStat } from '../champions/builds';
import { loadCatalog } from '../stats/catalog';
import { allPartitions, pickPartition } from '../stats/partition';
import { getChampionStats } from '../stats/repository';

type Query = z.infer<typeof tierListQuerySchema>;

export async function getTierList(db: Database, q: Query): Promise<TierListResponse> {
  const partition = pickPartition(await allPartitions(db), q);
  if (!partition) return { partition: null, rows: [] };

  const [rows, catalog] = await Promise.all([
    getChampionStats(db, partition.key, q.role),
    loadCatalog(db, q.locale as AppLocale),
  ]);

  // Nota calculada dentro de cada função (um top não compete com um suporte).
  const grades = new Map<string, Grade>();
  const byRole = new Map<string, typeof rows>();
  for (const r of rows) byRole.set(r.role, [...(byRole.get(r.role) ?? []), r]);
  for (const [role, list] of byRole) {
    const g = gradeTierList(
      list.map((r) => ({
        key: `${role}|${r.championId}`,
        winRateLow: r.winRateLow,
        games: r.games,
        pickRate: r.pickRate,
      })),
    );
    for (const [k, v] of g) grades.set(k, v);
  }

  const out: TierListRow[] = rows
    .filter((r) => roleSchema.safeParse(r.role).success)
    .map((r) => ({
      champion: (({ id, slug, name, image }) => ({ id, slug, name, image }))(
        catalog.champion(r.championId),
      ),
      role: r.role as Role,
      grade: grades.get(`${r.role}|${r.championId}`) ?? '?',
      stats: toStat(r),
      pickRate: r.pickRate,
      banRate: r.banRate,
    }));
  return { partition: partition.info, rows: out };
}
