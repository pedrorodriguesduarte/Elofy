import { describe, expect, it } from 'vitest';
import { gradeTierList } from './grade';

const row = (key: string, winRateLow: number, games = 100, pickRate = 0.05) => ({
  key,
  winRateLow,
  games,
  pickRate,
});

describe('gradeTierList', () => {
  it('distribui notas por percentil do limite inferior de Wilson', () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(`c${i}`, 0.6 - i * 0.01));
    const g = gradeTierList(rows);
    expect(g.get('c0')).toBe('S');
    expect(g.get('c1')).toBe('A');
    expect(g.get('c2')).toBe('A');
    expect(g.get('c3')).toBe('B');
    expect(g.get('c7')).toBe('C');
    expect(g.get('c9')).toBe('D');
  });

  it('amostra ou pick rate pequenos ficam com "?"', () => {
    const g = gradeTierList([row('a', 0.9, 5), row('b', 0.9, 100, 0.001), row('c', 0.4)]);
    expect(g.get('a')).toBe('?');
    expect(g.get('b')).toBe('?');
    expect(g.get('c')).not.toBe('?');
  });
});
