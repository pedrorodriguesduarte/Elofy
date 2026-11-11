import {
  buildOptionStats,
  championStats,
  type Database,
  dataFreshness,
  matchupStats,
} from '@elofy/db';
import { and, eq, like, notInArray } from 'drizzle-orm';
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

/**
 * Apaga as estatísticas derivadas de patches fora da janela (issue #50).
 * Só tabelas de leitura: as partidas brutas ficam (retenção é a issue #57).
 */
export async function pruneStatsOutside(db: Database, keepPatches: string[]): Promise<number> {
  if (keepPatches.length === 0) return 0;
  return db.transaction(async (tx) => {
    let removed = 0;
    for (const table of [championStats, buildOptionStats, matchupStats]) {
      const rows = await tx
        .delete(table)
        .where(notInArray(table.patch, keepPatches))
        .returning({ patch: table.patch });
      removed += rows.length;
    }
    const fresh = await tx
      .select({ key: dataFreshness.key })
      .from(dataFreshness)
      .where(like(dataFreshness.key, 'stats:%'));
    for (const { key } of fresh) {
      if (!keepPatches.includes(key.split(':').at(-1) ?? ''))
        await tx.delete(dataFreshness).where(eq(dataFreshness.key, key));
    }
    return removed;
  });
}
