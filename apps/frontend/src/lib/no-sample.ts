import { type PartitionInfo } from '@elofy/shared';

export type NoSampleReason =
  | { kind: 'region'; platform: string }
  | { kind: 'tier'; platform: string; tier: string }
  | { kind: 'patch'; platform: string; patch: string; tier?: string | undefined }
  | { kind: 'filter' };

/**
 * Por que o filtro não tem número: a região inteira ainda não tem partidas, ou só o elo,
 * ou só o patch. A tela diz isso em vez de preencher com outra região ou outro elo.
 */
export function noSampleReason(
  partitions: PartitionInfo[],
  f: {
    platform?: string | undefined;
    queue?: string | undefined;
    tier?: string | undefined;
    patch?: string | undefined;
  },
): NoSampleReason {
  const platform = f.platform ?? 'BR1';
  const queue = f.queue ?? 'RANKED_SOLO_5x5';
  const region = partitions.filter(
    (p) => p.platform === platform && p.queue === queue && p.totalMatches > 0,
  );
  if (region.length === 0) return { kind: 'region', platform };
  if (f.tier && !region.some((p) => p.tier === f.tier))
    return { kind: 'tier', platform, tier: f.tier };
  if (f.patch && !region.some((p) => p.patch === f.patch && (!f.tier || p.tier === f.tier)))
    return { kind: 'patch', platform, patch: f.patch, tier: f.tier };
  return { kind: 'filter' };
}

/**
 * Hora da última atualização da região pedida: a mais recente entre as partições dela
 * (mesmo as de amostra zero). Nunca pega a hora de outra região; sem partição, `null`.
 */
export function regionUpdatedAt(
  partitions: PartitionInfo[],
  platform: string,
  queue = 'RANKED_SOLO_5x5',
): string | null {
  let latest: string | null = null;
  for (const p of partitions) {
    if (p.platform !== platform || p.queue !== queue || !p.updatedAt) continue;
    if (latest === null || p.updatedAt > latest) latest = p.updatedAt;
  }
  return latest;
}
