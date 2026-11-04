import { describe, expect, it } from 'vitest';
import { normalizeName } from './text';

describe('normalizeName', () => {
  it('ignora acentos, apóstrofos e caixa', () => {
    expect(normalizeName("Kai'Sa")).toBe('kaisa');
    expect(normalizeName('Nunu e Willump')).toBe('nunuewillump');
    expect(normalizeName('Kha’Zix')).toBe('khazix');
    expect(normalizeName('Gnár')).toBe('gnar');
  });
});
