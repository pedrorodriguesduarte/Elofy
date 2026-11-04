import {
  buildOptionStats,
  championStats,
  type Database,
  dataFreshness,
  matchupStats,
} from '@elofy/db';
import { and, eq } from 'drizzle-orm';
import { chunk } from '../lib/mask';
import { type AggregateResult, type Partition } from '../pipeline/aggregate';

export function freshnessKey(p: Partition): string {
  return `stats:${p.platform}:${p.queueId}:${p.tier}:${p.patch}`;
}

/** Substitui as linhas agregadas da partição numa transação (leitura nunca vê estado parcial). */
export async function replacePartitionStats(
  db: Database,
  p: Partition,
  result: AggregateResult,
): Promise<void> {
  await db.transaction(async (tx) => {
    for (const table of [championStats, buildOptionStats, matchupStats]) {
      await tx
        .delete(table)
        .where(
          and(
            eq(table.patch, p.patch),
            eq(table.platform, p.platform),
            eq(table.queueId, p.queueId),
            eq(table.tier, p.tier),
          ),
        );
    }
    for (const rows of chunk(result.championStats, 1000))
      await tx.insert(championStats).values(rows);
    for (const rows of chunk(result.buildOptions, 1000))
      await tx.insert(buildOptionStats).values(rows);
    for (const rows of chunk(result.matchups, 1000)) await tx.insert(matchupStats).values(rows);

    const now = new Date();
    await tx
      .insert(dataFreshness)
      .values({ key: freshnessKey(p), label: `${result.totalMatches} partidas`, updatedAt: now })
      .onConflictDoUpdate({
        target: dataFreshness.key,
        set: { label: `${result.totalMatches} partidas`, updatedAt: now },
      });
  });
}
