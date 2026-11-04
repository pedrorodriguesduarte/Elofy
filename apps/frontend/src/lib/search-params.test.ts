import { tierListQuerySchema } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { parseFilters } from './search-params';

describe('parseFilters', () => {
  it('mantém válidos e descarta inválidos', () => {
    const f = parseFilters(tierListQuerySchema, {
      role: 'MIDDLE',
      tier: 'MADEIRA',
      patch: ['16.21', 'x'],
      foo: 'bar',
    });
    expect(f).toMatchObject({
      role: 'MIDDLE',
      patch: '16.21',
      platform: 'BR1',
      queue: 'RANKED_SOLO_5x5',
    });
    expect(f.tier).toBeUndefined();
    expect('foo' in f).toBe(false);
  });
});
