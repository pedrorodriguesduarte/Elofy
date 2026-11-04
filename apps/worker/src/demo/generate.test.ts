import { describe, expect, it } from 'vitest';
import { generateMatch, rng, skillSequence } from './generate';

describe('gerador da demo', () => {
  it('sequência de skills com R em 6/11/16 e máximo 5 por skill', () => {
    const s = skillSequence('Q>E>W');
    expect(s).toHaveLength(18);
    expect([s[5], s[10], s[15]]).toEqual(['R', 'R', 'R']);
    expect(s.split('').filter((x) => x === 'Q')).toHaveLength(5);
  });

  it('partida válida e determinística', () => {
    const a = generateMatch(rng(1), 1, 'GOLD', 3, '16.21', 0);
    const b = generateMatch(rng(1), 1, 'GOLD', 3, '16.21', 0);
    expect(a).toEqual(b);
    expect(a.participants).toHaveLength(10);
    expect(new Set(a.participants.map((p) => p.championId)).size).toBe(10);
    expect(a.participants.filter((p) => p.win)).toHaveLength(5);
  });
});
