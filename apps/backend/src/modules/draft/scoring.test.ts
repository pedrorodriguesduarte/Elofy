import { describe, expect, it } from 'vitest';
import { damageProfile, scoreItem } from './scoring';

const stat = (winRateLow: number, seal: 'alta' | 'media' | 'baixa' = 'media') => ({
  games: 500,
  wins: 260,
  winRate: winRateLow + 0.03,
  winRateLow,
  winRateHigh: winRateLow + 0.06,
  seal,
});

describe('damageProfile', () => {
  it('estima dano mágico/físico e conta tanques e assassinos', () => {
    const p = damageProfile([
      { info: { attack: 2, defense: 3, magic: 8 }, tags: ['Mage'] },
      { info: { attack: 1, defense: 4, magic: 9 }, tags: ['Mage'] },
      { info: { attack: 5, defense: 9, magic: 5 }, tags: ['Tank'] },
      { info: { attack: 9, defense: 2, magic: 1 }, tags: ['Assassin'] },
      { info: null, tags: [] },
    ]);
    expect(p.known).toBe(4);
    expect(p.magic).toBeCloseTo((0.8 + 0.9 + 0.5 + 0.1) / 4);
    expect(p.tanks).toBe(1);
    expect(p.assassins).toBe(1);
  });

  it('sem dados = 50/50', () => {
    expect(damageProfile([{ info: null, tags: [] }])).toMatchObject({
      magic: 0.5,
      physical: 0.5,
      known: 0,
    });
  });
});

describe('scoreItem', () => {
  const magicEnemy = { physical: 0.25, magic: 0.75, tanks: 0, assassins: 0, known: 5 };
  const tankEnemy = { physical: 0.5, magic: 0.5, tanks: 3, assassins: 0, known: 5 };

  it('resistência mágica sobe contra time mágico', () => {
    const mr = scoreItem(
      { itemId: 1, tags: ['SpellBlock'], stats: stat(0.48), pickRate: 0.1 },
      magicEnemy,
    );
    const armor = scoreItem(
      { itemId: 2, tags: ['Armor'], stats: stat(0.48), pickRate: 0.1 },
      magicEnemy,
    );
    expect(mr.score).toBeGreaterThan(armor.score);
    expect(mr.reasons).toContain('vsMagic');
    expect(armor.reasons).not.toContain('vsPhysical');
  });

  it('penetração contra tanques; amostra baixa é sinalizada', () => {
    const r = scoreItem(
      { itemId: 3, tags: ['ArmorPenetration'], stats: stat(0.4, 'baixa'), pickRate: 0.5 },
      tankEnemy,
    );
    expect(r.reasons).toEqual(['popular', 'lowSample', 'vsTanks']);
  });

  it('sem draft conhecido, só desempenho', () => {
    const r = scoreItem(
      { itemId: 4, tags: ['SpellBlock'], stats: stat(0.52), pickRate: 0.2 },
      { ...magicEnemy, known: 0 },
    );
    expect(r.reasons).toEqual(['strong']);
  });
});
