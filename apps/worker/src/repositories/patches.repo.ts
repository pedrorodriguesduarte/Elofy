import { type Database, patches } from '@elofy/db';
import { asc, min, sql } from 'drizzle-orm';
import { recentPatchWindow } from '../pipeline/patch-window';

/** Os `n` patches mais novos segundo o Data Dragon (tabela `patches`, posição 0 = mais novo). */
export async function loadPatchWindow(db: Database, n: number): Promise<string[]> {
  const rows = await db
    .select({ patch: patches.patch, first: min(patches.position) })
    .from(patches)
    .groupBy(patches.patch)
    .orderBy(asc(sql`min(${patches.position})`))
    .limit(n);
  return recentPatchWindow(
    rows.map((r) => r.patch),
    n,
  );
}
