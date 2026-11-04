import { type Database, dataFreshness } from '@elofy/db';
import { comparePatchDesc, type MetaFiltersResponse } from '@elofy/shared';
import { eq } from 'drizzle-orm';
import { allPartitions } from '../stats/partition';
import { getDdragonVersion } from '../stats/repository';

export async function getMetaFilters(db: Database): Promise<MetaFiltersResponse> {
  const [partitions, ddragonVersion, demo] = await Promise.all([
    allPartitions(db),
    getDdragonVersion(db),
    db.select().from(dataFreshness).where(eq(dataFreshness.key, 'demo')).limit(1),
  ]);
  const latestPatch =
    [...new Set(partitions.map((p) => p.patch))].sort(comparePatchDesc)[0] ?? null;
  return { partitions, latestPatch, ddragonVersion, demo: demo.length > 0 };
}
