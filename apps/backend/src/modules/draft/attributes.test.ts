import { describe, expect, it } from 'vitest';
import {
  archetypeOf,
  isFinalItem,
  pickBoots,
  scoreByAttributes,
  type ItemCandidate,
} from './attributes';

const item = (id: number, tags: string[], over: Partial<ItemCandidate> = {}): ItemCandidate => ({
  id,
  tags,
  goldTotal: 3000,
  into: [],
  depth: 3,
  purchasable: true,
  summonersRift: true,
  ...over,
});
const none = {
  physical: 0.5,
  magic: 0.5,
  tanks: 0,
  assassins: 0,
  healers: 0,
  crowdControl: 0,
  known: 0,
};

describe('archetypeOf', () => {
  it('usa tags e notas do Data Dragon', () => {
    expect(archetypeOf(['Mage', 'Assassin'], { attack: 3, defense: 4, magic: 8 })).toBe('mage');
    expect(archetypeOf(['Marksman'], { attack: 9, defense: 2, magic: 3 })).toBe('marksman');
    expect(archetypeOf(['Assassin'], { attack: 9, defense: 2, magic: 1 })).toBe('assassin');
    expect(archetypeOf(['Tank', 'Support'], { attack: 4, defense: 8, magic: 3 })).toBe('tank');
    expect(archetypeOf(['Support', 'Mage'], { attack: 4, defense: 3, magic: 7 })).toBe('support');
    expect(archetypeOf(['Fighter'], { attack: 8, defense: 5, magic: 2 })).toBe('fighter');
  });
});

describe('scoreByAttributes', () => {
  it('mago prefere poder de habilidade e descarta item físico', () => {
    const ap = scoreByAttributes(item(1, ['SpellDamage', 'Mana']), 'mage', none);
    const ad = scoreByAttributes(item(2, ['Damage', 'CriticalStrike']), 'mage', none);
    expect(ap.score).toBeGreaterThan(0);
    expect(ap.reasons).toEqual(['fitsChampion']);
    expect(ad.score).toBeLessThan(0);
  });

  it('time inimigo físico valoriza armadura', () => {
    const enemy = {
      physical: 0.8,
      magic: 0.2,
      tanks: 0,
      assassins: 0,
      healers: 0,
      crowdControl: 0,
      known: 5,
    };
    const r = scoreByAttributes(item(3, ['SpellDamage', 'Armor']), 'mage', enemy);
    expect(r.reasons).toContain('vsPhysical');
  });
});

describe('isFinalItem / pickBoots', () => {
  it("só itens finais do Summoner's Rift", () => {
    expect(isFinalItem(item(1, ['Damage']))).toBe(true);
    expect(isFinalItem(item(2, ['Damage'], { into: [3] }))).toBe(false);
    expect(isFinalItem(item(3, ['Boots']))).toBe(false);
    expect(isFinalItem(item(4, ['Damage'], { summonersRift: false }))).toBe(false);
  });

  it('bota pela composição inimiga', () => {
    const boots = [
      item(3006, ['Boots', 'AttackSpeed'], { depth: 2 }),
      item(3047, ['Boots', 'Armor'], { depth: 2 }),
      item(3111, ['Boots', 'SpellBlock', 'Tenacity'], { depth: 2 }),
      item(3020, ['Boots', 'MagicPenetration'], { depth: 2 }),
    ];
    expect(pickBoots(boots, 'fighter', { ...none, physical: 0.8, magic: 0.2, known: 5 })?.id).toBe(
      3047,
    );
    expect(pickBoots(boots, 'fighter', { ...none, physical: 0.2, magic: 0.8, known: 5 })?.id).toBe(
      3111,
    );
    expect(pickBoots(boots, 'mage', none)?.id).toBe(3020);
    expect(pickBoots(boots, 'marksman', none)?.id).toBe(3006);
  });
});
