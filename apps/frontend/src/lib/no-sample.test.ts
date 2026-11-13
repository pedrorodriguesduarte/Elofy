import { type PartitionInfo } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { noSampleReason, regionUpdatedAt } from './no-sample';

const p = (platform: string, tier: string, patch: string, totalMatches = 10): PartitionInfo => ({
  platform,
  queue: 'RANKED_SOLO_5x5',
  tier,
  patch,
  totalMatches,
  updatedAt: null,
});
const all = [p('BR1', 'GOLD', '16.22'), p('BR1', 'SILVER', '16.21')];

describe('noSampleReason', () => {
  it('região sem nenhuma partida', () => {
    expect(noSampleReason(all, { platform: 'KR' })).toEqual({ kind: 'region', platform: 'KR' });
  });
  it('elo sem partida naquela região', () => {
    expect(noSampleReason(all, { platform: 'BR1', tier: 'IRON' })).toMatchObject({ kind: 'tier' });
  });
  it('patch sem partida para o elo pedido', () => {
    expect(noSampleReason(all, { tier: 'GOLD', patch: '16.21' })).toMatchObject({
      kind: 'patch',
      patch: '16.21',
    });
  });
  it('partição com 0 partidas não conta como amostra', () => {
    expect(noSampleReason([p('NA1', 'GOLD', '16.22', 0)], { platform: 'NA1' }).kind).toBe('region');
  });
});

describe('regionUpdatedAt', () => {
  const at = (platform: string, updatedAt: string | null, totalMatches = 0): PartitionInfo => ({
    ...p(platform, 'GOLD', '16.22', totalMatches),
    updatedAt,
  });
  it('usa só partições da região pedida', () => {
    const parts = [at('BR1', '2026-11-12T10:00:00.000Z', 50), at('KR', '2026-11-10T08:00:00.000Z')];
    expect(regionUpdatedAt(parts, 'KR')).toBe('2026-11-10T08:00:00.000Z');
  });
  it('região sem partição não herda a hora do BR', () => {
    expect(regionUpdatedAt([at('BR1', '2026-11-12T10:00:00.000Z', 50)], 'NA1')).toBeNull();
  });
});
