import { type Database, patches } from '@elofy/db';
import { comparePatchDesc, type MetaFiltersResponse } from '@elofy/shared';
import { asc } from 'drizzle-orm';
import { allPartitions } from '../stats/partition';
import { getDdragonVersion } from '../stats/repository';

export async function getMetaFilters(db: Database): Promise<MetaFiltersResponse> {
  const [partitions, ddragonVersion, versions] = await Promise.all([
    allPartitions(db),
    getDdragonVersion(db),
    db.select({ patch: patches.patch }).from(patches).orderBy(asc(patches.position)).limit(400),
  ]);
  const realPatches = [...new Set(versions.map((v) => v.patch))].slice(0, 40);
  const latestPatch =
    [...new Set(partitions.map((p) => p.patch))].sort(comparePatchDesc)[0] ?? null;
  return {
    partitions,
    latestPatch,
    ddragonVersion,
    patches: realPatches,
    currentPatch: realPatches[0] ?? null,
  };
}
