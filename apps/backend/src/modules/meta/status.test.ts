import { describe, expect, it } from 'vitest';
import { isIngestStale } from './status';

describe('isIngestStale', () => {
  const now = new Date('2026-11-11T12:00:00Z');
  it('parada quando a última partida passou do limite', () => {
    expect(isIngestStale(new Date('2026-11-06T17:20:00Z'), now, 180, true)).toBe(true);
  });
  it('em dia dentro do limite', () => {
    expect(isIngestStale(new Date('2026-11-11T10:30:00Z'), now, 180, true)).toBe(false);
  });
  it('sem chave ou sem partidas não é "parada" (é outro aviso)', () => {
    expect(isIngestStale(new Date('2026-11-01T00:00:00Z'), now, 180, false)).toBe(false);
    expect(isIngestStale(null, now, 180, true)).toBe(false);
  });
});
