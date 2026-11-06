import { type PartitionInfo } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { pickPartition, pickPartitionForChampion } from './partition';

const p = (
  patch: string,
  tier: string,
  totalMatches: number,
  queue: PartitionInfo['queue'] = 'RANKED_SOLO_5x5',
): PartitionInfo => ({
  platform: 'BR1',
  queue,
  tier,
  patch,
  totalMatches,
  updatedAt: null,
});

const all = [
  p('16.9', 'GOLD', 900),
  p('16.10', 'GOLD', 100),
  p('16.10', 'PLATINUM', 300),
  p('16.10', 'GOLD', 50, 'RANKED_FLEX_SR'),
];

describe('pickPartition', () => {
  it('sem filtros: patch mais recente e elo com mais partidas', () => {
    expect(pickPartition(all, { platform: 'BR1', queue: 'RANKED_SOLO_5x5' })?.info).toMatchObject({
      patch: '16.10',
      tier: 'PLATINUM',
    });
  });

  it('respeita elo e patch pedidos', () => {
    expect(
      pickPartition(all, { platform: 'BR1', queue: 'RANKED_SOLO_5x5', tier: 'GOLD', patch: '16.9' })
        ?.key,
    ).toEqual({
      patch: '16.9',
      platform: 'BR1',
      queueId: 420,
      tier: 'GOLD',
    });
  });

  it('separa por fila', () => {
    expect(pickPartition(all, { platform: 'BR1', queue: 'RANKED_FLEX_SR' })?.key.queueId).toBe(440);
  });

  it('retorna null sem dados', () => {
    expect(pickPartition(all, { platform: 'KR', queue: 'RANKED_SOLO_5x5' })).toBeNull();
    expect(
      pickPartition(all, { platform: 'BR1', queue: 'RANKED_SOLO_5x5', patch: '15.1' }),
    ).toBeNull();
  });
});

describe('pickPartitionForChampion (modo automático do campeão)', () => {
  const sample = (patch: string, tier: string, role: string, games: number, platform = 'BR1') => ({
    patch,
    tier,
    role,
    games,
    platform,
    queueId: 420,
  });

  it('usa o patch e o elo em que o campeão tem jogos, não o maior da região', () => {
    // A partição geral escolheria 16.10 PLATINUM; o campeão só jogou em 16.9 GOLD.
    const r = pickPartitionForChampion(all, [sample('16.9', 'GOLD', 'MIDDLE', 12)], {
      platform: 'BR1',
      queue: 'RANKED_SOLO_5x5',
    });
    expect(r?.key).toMatchObject({ patch: '16.9', tier: 'GOLD' });
  });

  it('respeita função, elo e patch pedidos', () => {
    const samples = [sample('16.10', 'GOLD', 'TOP', 5), sample('16.10', 'PLATINUM', 'MIDDLE', 9)];
    const q = { platform: 'BR1', queue: 'RANKED_SOLO_5x5' as const };
    expect(pickPartitionForChampion(all, samples, { ...q, role: 'TOP' })?.key.tier).toBe('GOLD');
    expect(
      pickPartitionForChampion(all, samples, { ...q, tier: 'GOLD', role: 'MIDDLE' }),
    ).toBeNull();
  });

  it('nunca usa amostra de outra região', () => {
    const r = pickPartitionForChampion(all, [sample('16.10', 'GOLD', 'MIDDLE', 40, 'KR')], {
      platform: 'BR1',
      queue: 'RANKED_SOLO_5x5',
    });
    expect(r).toBeNull();
  });
});
