import { describe, expect, it } from 'vitest';
import { chunk, maskPuuid } from './mask';

describe('maskPuuid', () => {
  it('não expõe o PUUID completo', () => {
    const puuid = 'abcdefghijklmnopqrstuvwxyz0123456789';
    expect(maskPuuid(puuid)).toBe('abcdef…89');
    expect(maskPuuid('short')).toBe('***');
  });
});

describe('chunk', () => {
  it('divide em blocos', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
