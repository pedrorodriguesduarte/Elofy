import { describe, expect, it } from 'vitest';
import { buildOverview, previousPatchOf, type StatRow } from './overview';

const row = (
  championId: number,
  role: string,
  games: number,
  winRate: number,
  pickRate = 0.05,
  banRate = 0,
): StatRow => ({
  role,
  championId,
  games,
  wins: Math.round(games * winRate),
  winRate,
  winRateLow: winRate - 0.05,
  winRateHigh: winRate + 0.05,
  seal: 'media',
  pickRate,
  banRate,
});
const champ = (id: number) => ({ id, slug: `c${id}`, name: `C${id}`, image: null });

describe('previousPatchOf', () => {
  it('acha o patch anterior em ordem numérica', () => {
    expect(previousPatchOf('16.10', ['16.9', '16.10', '16.8'])).toBe('16.9');
    expect(previousPatchOf('16.8', ['16.9', '16.8'])).toBeNull();
  });
});

describe('buildOverview', () => {
  const current = [
    row(1, 'TOP', 300, 0.55, 0.1, 0.3),
    row(1, 'MIDDLE', 30, 0.5, 0.01, 0.3),
    row(2, 'TOP', 200, 0.48, 0.2, 0.05),
    row(3, 'JUNGLE', 500, 0.52, 0.3, 0.4),
    row(4, 'UTILITY', 10, 0.8, 0.01, 0),
  ];
  const previous = [row(1, 'TOP', 300, 0.5), row(2, 'TOP', 200, 0.52), row(3, 'JUNGLE', 500, 0.52)];
  const o = buildOverview(current, previous, champ);

  it('mais fortes pelo limite inferior, ignorando amostra pequena', () => {
    expect(o.strongest.map((r) => r.champion.id)).toEqual([1, 3, 1, 2]);
    expect(o.strongest.some((r) => r.champion.id === 4)).toBe(false);
  });

  it('mais banidos: uma linha por campeão, sem função', () => {
    expect(o.mostBanned.map((r) => r.champion.id)).toEqual([3, 1, 2]);
    expect(o.mostBanned[0]?.role).toBeNull();
  });

  it('mais escolhidos por pick rate', () => {
    expect(o.mostPicked[0]?.champion.id).toBe(3);
  });

  it('subiram e caíram contra o patch anterior', () => {
    expect(o.risers.map((r) => [r.champion.id, Number(r.delta?.toFixed(2))])).toEqual([[1, 0.05]]);
    expect(o.fallers.map((r) => [r.champion.id, Number(r.delta?.toFixed(2))])).toEqual([
      [2, -0.04],
    ]);
  });

  it('melhores por rota', () => {
    expect(o.byRole.find((g) => g.role === 'TOP')?.rows.map((r) => r.champion.id)).toEqual([1, 2]);
  });
});
