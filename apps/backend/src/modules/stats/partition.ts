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

export type ChampionSample = {
  patch: string;
  platform: string;
  queueId: number;
  tier: string;
  role: string;
  games: number;
};

/**
 * Modo automático para um campeão: entre as partições que o filtro permite (região e fila
 * fixas; elo e patch só se a pessoa escolheu), fica com a mais recente em que ESTE campeão
 * tem jogos (na função pedida, se houver). Nunca troca de região nem de fila.
 * Sem nenhuma, devolve null e a tela diz que não há amostra.
 */
export function pickPartitionForChampion(
  partitions: PartitionInfo[],
  samples: ChampionSample[],
  q: {
    platform: string;
    queue: RankedQueue;
    tier?: string | undefined;
    patch?: string | undefined;
    role?: string | undefined;
  },
): ResolvedPartition | null {
  const queueId = MATCH_QUEUE_IDS[q.queue];
  const games = new Map<string, number>();
  for (const s of samples) {
    if (s.games <= 0 || s.platform !== q.platform || s.queueId !== queueId) continue;
    if (q.role && s.role !== q.role) continue;
    const key = `${s.patch}|${s.tier}`;
    games.set(key, (games.get(key) ?? 0) + s.games);
  }
  const chosen = partitions
    .filter(
      (p) =>
        p.platform === q.platform &&
        p.queue === q.queue &&
        (!q.tier || p.tier === q.tier) &&
        (!q.patch || p.patch === q.patch) &&
        games.has(`${p.patch}|${p.tier}`),
    )
    .sort(
      (a, b) =>
        comparePatchDesc(a.patch, b.patch) ||
        (games.get(`${b.patch}|${b.tier}`) ?? 0) - (games.get(`${a.patch}|${a.tier}`) ?? 0),
    )[0];
  if (!chosen) return null;
  return {
    info: chosen,
    key: { patch: chosen.patch, platform: chosen.platform, queueId, tier: chosen.tier },
  };
}
