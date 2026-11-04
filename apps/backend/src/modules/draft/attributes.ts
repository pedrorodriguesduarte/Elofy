import { type DamageProfile, type DraftReason } from '@elofy/shared';
import { type ChampionInfo } from '../stats/catalog';
import { HEAVY_SHARE, TANKS_THRESHOLD } from './scoring';

export type Archetype = 'mage' | 'marksman' | 'assassin' | 'fighter' | 'tank' | 'support';

/** Arquétipo a partir das tags e notas reais do Data Dragon. */
export function archetypeOf(tags: string[], info: ChampionInfo | null): Archetype {
  const primary = tags[0];
  const magic = info ? info.magic > info.attack : primary === 'Mage';
  if (primary === 'Marksman') return 'marksman';
  if (primary === 'Support') return magic ? 'support' : 'tank';
  if (primary === 'Tank') return 'tank';
  if (primary === 'Mage' || (magic && primary !== 'Fighter')) return 'mage';
  if (primary === 'Assassin') return magic ? 'mage' : 'assassin';
  return magic ? 'mage' : 'fighter';
}

/** Peso de cada tag de item do Data Dragon por arquétipo. */
const WANTS: Record<Archetype, Record<string, number>> = {
  mage: {
    SpellDamage: 3,
    MagicPenetration: 1.5,
    Mana: 0.5,
    AbilityHaste: 0.7,
    CooldownReduction: 0.7,
  },
  marksman: {
    CriticalStrike: 2,
    AttackSpeed: 2,
    Damage: 2,
    ArmorPenetration: 1,
    LifeSteal: 0.5,
    OnHit: 1,
  },
  assassin: { Damage: 3, ArmorPenetration: 2, AbilityHaste: 0.7, CooldownReduction: 0.7 },
  fighter: {
    Damage: 2,
    Health: 2,
    AbilityHaste: 1,
    CooldownReduction: 1,
    ArmorPenetration: 0.5,
    LifeSteal: 0.5,
  },
  tank: { Health: 2, Armor: 2, SpellBlock: 2, AbilityHaste: 0.5, CooldownReduction: 0.5 },
  support: {
    Mana: 1,
    AbilityHaste: 1.2,
    CooldownReduction: 1.2,
    Health: 0.8,
    SpellDamage: 1,
    ManaRegen: 1,
  },
};

export type ItemCandidate = {
  id: number;
  tags: string[];
  goldTotal: number | null;
  into: number[];
  depth: number;
  purchasable: boolean;
  summonersRift: boolean;
};

/** Item final (lendário) do Summoner's Rift, que não seja bota nem consumível. */
export function isFinalItem(i: ItemCandidate): boolean {
  return (
    i.summonersRift &&
    i.purchasable &&
    !i.tags.includes('Boots') &&
    !i.tags.includes('Consumable') &&
    !i.tags.includes('Trinket') &&
    i.into.length === 0 &&
    (i.depth >= 3 || (i.goldTotal ?? 0) >= 2200)
  );
}

export function scoreByAttributes(
  item: ItemCandidate,
  archetype: Archetype,
  enemy: DamageProfile,
): { score: number; reasons: DraftReason[] } {
  const wants = WANTS[archetype];
  let fit = item.tags.reduce((s, tag) => s + (wants[tag] ?? 0), 0);
  // Item do tipo de dano errado (ex.: mago com item só de dano físico) sai da lista.
  const physicalChamp =
    archetype === 'marksman' || archetype === 'assassin' || archetype === 'fighter';
  if (physicalChamp && item.tags.includes('SpellDamage') && !item.tags.includes('Damage')) fit -= 4;
  if (archetype === 'mage' && item.tags.includes('Damage') && !item.tags.includes('SpellDamage'))
    fit -= 4;
  if (
    archetype === 'tank' &&
    (item.tags.includes('CriticalStrike') || item.tags.includes('SpellDamage'))
  )
    fit -= 2;

  const reasons: DraftReason[] = fit > 0 ? ['fitsChampion'] : [];
  let score = fit;
  if (enemy.known > 0) {
    if (enemy.magic >= HEAVY_SHARE && item.tags.includes('SpellBlock')) {
      score += 1.5;
      reasons.push('vsMagic');
    }
    if (enemy.physical >= HEAVY_SHARE && item.tags.includes('Armor')) {
      score += 1.5;
      reasons.push('vsPhysical');
    }
    if (
      enemy.tanks >= TANKS_THRESHOLD &&
      (item.tags.includes('ArmorPenetration') || item.tags.includes('MagicPenetration'))
    ) {
      score += 1.5;
      reasons.push('vsTanks');
    }
    if (enemy.assassins >= 2 && item.tags.includes('Health')) {
      score += 1;
      reasons.push('vsBurst');
    }
  }
  return { score, reasons };
}

/** Bota pelo arquétipo e pelo time inimigo. */
export function pickBoots(
  boots: ItemCandidate[],
  archetype: Archetype,
  enemy: DamageProfile,
): ItemCandidate | null {
  const finals = boots.filter(
    (b) => b.tags.includes('Boots') && b.summonersRift && b.purchasable && b.depth >= 2,
  );
  const by = (tag: string) => finals.find((b) => b.tags.includes(tag)) ?? null;
  if (enemy.known > 0 && enemy.physical >= HEAVY_SHARE && archetype !== 'marksman')
    return by('Armor') ?? finals[0] ?? null;
  if (enemy.known > 0 && enemy.magic >= HEAVY_SHARE && archetype !== 'marksman')
    return by('SpellBlock') ?? finals[0] ?? null;
  if (archetype === 'marksman') return by('AttackSpeed') ?? finals[0] ?? null;
  if (archetype === 'mage') return by('MagicPenetration') ?? finals[0] ?? null;
  if (archetype === 'tank') return by('Armor') ?? by('SpellBlock') ?? finals[0] ?? null;
  return by('AbilityHaste') ?? by('CooldownReduction') ?? by('SpellBlock') ?? finals[0] ?? null;
}
