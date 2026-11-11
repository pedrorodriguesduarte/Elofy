import { describe, expect, it } from 'vitest';
import { ingestStartTime, isInPatchWindow, recentPatchWindow } from './patch-window';

describe('janela de patches', () => {
  const ddragon = ['16.22', '16.21', '16.21', '16.20', '16.19', '14.22'];

  it('pega os n mais novos, sem repetir', () => {
    expect(recentPatchWindow(ddragon, 3)).toEqual(['16.22', '16.21', '16.20']);
  });

  it('partida de patch antigo fica de fora', () => {
    const w = recentPatchWindow(ddragon, 3);
    expect(isInPatchWindow('16.21', w)).toBe(true);
    expect(isInPatchWindow('14.22', w)).toBe(false);
  });

  it('sem Data Dragon sincronizado, não corta nada', () => {
    expect(isInPatchWindow('14.22', [])).toBe(true);
  });

  it('startTime em segundos, N dias antes', () => {
    expect(ingestStartTime(new Date('2026-11-11T00:00:00Z'), 45)).toBe(
      Math.floor(Date.parse('2026-09-27T00:00:00Z') / 1000),
    );
  });
});
