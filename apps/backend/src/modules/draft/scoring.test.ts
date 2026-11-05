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
      { info: { attack: 9, defense: 2, magic: 1 }, tags: ['Assassin'], heal: true },
      { info: null, tags: [], cc: true },
    ]);
    expect(p.known).toBe(4);
    expect(p.magic).toBeCloseTo((0.8 + 0.9 + 0.5 + 0.1) / 4);
    expect(p.tanks).toBe(1);
    expect(p.assassins).toBe(1);
    expect(p.healers).toBe(1);
    expect(p.crowdControl).toBe(1);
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
  const magicEnemy = {
    physical: 0.25,
    magic: 0.75,
    tanks: 0,
    assassins: 0,
    healers: 0,
    crowdControl: 0,
    known: 5,
  };
  const tankEnemy = {
    physical: 0.5,
    magic: 0.5,
    tanks: 3,
    assassins: 0,
    healers: 0,
    crowdControl: 0,
    known: 5,
  };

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

  it('feridas graves sobem quando o time inimigo cura', () => {
    const enemy = { ...magicEnemy, magic: 0.5, physical: 0.5, healers: 2 };
    const grievous = scoreItem(
      { itemId: 5, tags: ['SpellDamage'], grievous: true, stats: stat(0.48), pickRate: 0.1 },
      enemy,
    );
    const plain = scoreItem(
      { itemId: 6, tags: ['SpellDamage'], stats: stat(0.48), pickRate: 0.1 },
      enemy,
    );
    expect(grievous.score).toBeGreaterThan(plain.score);
    expect(grievous.reasons).toContain('vsHeal');
    expect(plain.reasons).not.toContain('vsHeal');
  });

  it('tenacidade sobe com controle duro, e um campeão só não basta', () => {
    const many = { ...tankEnemy, tanks: 0, crowdControl: 3 };
    const one = { ...many, crowdControl: 1 };
    const item = {
      itemId: 7,
      tags: ['Health'],
      tenacity: true,
      stats: stat(0.48),
      pickRate: 0.1,
    };
    expect(scoreItem(item, many).reasons).toContain('vsCrowdControl');
    expect(scoreItem(item, one).reasons).not.toContain('vsCrowdControl');
  });

  it('o draft muda a ordem: feridas graves passam à frente contra time que cura', () => {
    const neutral = { ...magicEnemy, magic: 0.5, physical: 0.5 };
    const healing = { ...neutral, healers: 2 };
    const items = [
      { itemId: 1, tags: ['Damage'], stats: stat(0.5), pickRate: 0.2 },
      { itemId: 2, tags: ['Damage'], grievous: true, stats: stat(0.48), pickRate: 0.2 },
    ];
    const order = (enemy: typeof neutral) =>
      items
        .map((c) => ({ id: c.itemId, ...scoreItem(c, enemy) }))
        .sort((a, b) => b.score - a.score)
        .map((x) => x.id);
    expect(order(neutral)).toEqual([1, 2]);
    expect(order(healing)).toEqual([2, 1]);
  });

  it('o draft muda a ordem: tenacidade passa à frente com 3 controles', () => {
    const neutral = { ...magicEnemy, magic: 0.5, physical: 0.5 };
    const items = [
      { itemId: 1, tags: ['Damage'], stats: stat(0.5), pickRate: 0.2 },
      { itemId: 2, tags: ['Damage'], tenacity: true, stats: stat(0.48), pickRate: 0.2 },
    ];
    const first = (enemy: typeof neutral) =>
      items
        .map((c) => ({ id: c.itemId, ...scoreItem(c, enemy) }))
        .sort((a, b) => b.score - a.score)[0]!.id;
    expect(first({ ...neutral, crowdControl: 2 })).toBe(1);
    expect(first({ ...neutral, crowdControl: 3 })).toBe(2);
  });

  it('sem draft conhecido, só desempenho', () => {
    const r = scoreItem(
      { itemId: 4, tags: ['SpellBlock'], stats: stat(0.52), pickRate: 0.2 },
      { ...magicEnemy, known: 0 },
    );
    expect(r.reasons).toEqual(['strong']);
  });
});
