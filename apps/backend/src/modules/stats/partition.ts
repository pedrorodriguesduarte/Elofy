import { type Database } from '@elofy/db';
import {
  comparePatchDesc,
  MATCH_QUEUE_IDS,
  type PartitionInfo,
  type RankedQueue,
} from '@elofy/shared';
import { listPartitions, type PartitionKey } from './repository';

const QUEUE_BY_ID = Object.fromEntries(
  Object.entries(MATCH_QUEUE_IDS).map(([k, v]) => [v, k]),
) as Record<number, RankedQueue>;

export type ResolvedPartition = { key: PartitionKey; info: PartitionInfo };

export async function allPartitions(db: Database): Promise<PartitionInfo[]> {
  const rows = await listPartitions(db);
  return rows
    .filter((r) => QUEUE_BY_ID[r.queueId])
    .map((r) => ({
      platform: r.platform,
      queue: QUEUE_BY_ID[r.queueId] as RankedQueue,
      tier: r.tier,
      patch: r.patch,
      totalMatches: r.totalMatches ?? 0,
      updatedAt: r.computedAt ? new Date(r.computedAt).toISOString() : null,
    }))
    .sort((a, b) => comparePatchDesc(a.patch, b.patch) || b.totalMatches - a.totalMatches);
}

/**
 * Escolhe a partição pedida. Sem patch: o mais recente com dados.
 * Sem elo: o elo com mais partidas naquele patch.
 */
export function pickPartition(
  partitions: PartitionInfo[],
  q: {
    platform: string;
    queue: RankedQueue;
    tier?: string | undefined;
    patch?: string | undefined;
  },
): ResolvedPartition | null {
  const candidates = partitions.filter(
    (p) => p.platform === q.platform && p.queue === q.queue && (!q.tier || p.tier === q.tier),
  );
  if (candidates.length === 0) return null;
  const patch = q.patch ?? [...new Set(candidates.map((c) => c.patch))].sort(comparePatchDesc)[0];
  const chosen = candidates
    .filter((c) => c.patch === patch)
    .sort((a, b) => b.totalMatches - a.totalMatches)[0];
  if (!chosen) return null;
  return {
    info: chosen,
    key: {
      patch: chosen.patch,
      platform: chosen.platform,
      queueId: MATCH_QUEUE_IDS[chosen.queue],
      tier: chosen.tier,
    },
  };
}
