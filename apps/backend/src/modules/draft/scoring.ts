import { type DamageProfile, type DraftReason, type Stat } from '@elofy/shared';
import { type ChampionInfo } from '../stats/catalog';

export type ProfileInput = {
  info: ChampionInfo | null;
  tags: string[];
  /** Cura no texto da habilidade. Sem texto sincronizado, fica falso (não inventamos). */
  heal?: boolean;
  cc?: boolean;
};

/**
 * Perfil de dano de um time a partir do Data Dragon (info.attack × info.magic).
 * Estimativa grosseira e explícita: o Data Dragon não traz dano real por campeão.
 */
export function damageProfile(team: ProfileInput[]): DamageProfile {
  const known = team.filter((c) => c.info && c.info.attack + c.info.magic > 0);
  const share = (c: ProfileInput) => c.info!.magic / (c.info!.attack + c.info!.magic);
  const magic = known.length ? known.reduce((s, c) => s + share(c), 0) / known.length : 0.5;
  return {
    physical: 1 - magic,
    magic,
    tanks: team.filter((c) => c.tags.includes('Tank') || (c.info?.defense ?? 0) >= 7).length,
    assassins: team.filter((c) => c.tags.includes('Assassin')).length,
    healers: team.filter((c) => c.heal).length,
    crowdControl: team.filter((c) => c.cc).length,
    known: known.length,
  };
}

/** Limiar para dizer que um time é "majoritariamente" de um tipo de dano. */
export const HEAVY_SHARE = 0.6;
export const TANKS_THRESHOLD = 2;
/** Dois ou mais campeões com cura no texto da habilidade. */
export const HEALERS_THRESHOLD = 2;
/** Três ou mais campeões com controle duro. Desaceleração não entra. */
export const CC_THRESHOLD = 3;

export type ItemFlags = { tags: string[]; grievous?: boolean; tenacity?: boolean };

/** Razões em que o item responde ao draft. Os pesos ficam em cada pontuador. */
export function draftMatchReasons(enemy: DamageProfile, item: ItemFlags): DraftReason[] {
  if (enemy.known <= 0) return [];
  const has = (...tags: string[]) => tags.some((tag) => item.tags.includes(tag));
  const reasons: DraftReason[] = [];
  if (enemy.magic >= HEAVY_SHARE && has('SpellBlock')) reasons.push('vsMagic');
  if (enemy.physical >= HEAVY_SHARE && has('Armor')) reasons.push('vsPhysical');
  if (enemy.tanks >= TANKS_THRESHOLD && has('ArmorPenetration', 'MagicPenetration'))
    reasons.push('vsTanks');
  if (enemy.assassins >= 2 && has('Health')) reasons.push('vsBurst');
  if (enemy.healers >= HEALERS_THRESHOLD && item.grievous) reasons.push('vsHeal');
  if (enemy.crowdControl >= CC_THRESHOLD && item.tenacity) reasons.push('vsCrowdControl');
  return reasons;
}

const STAT_BONUS: Partial<Record<DraftReason, number>> = {
  vsMagic: 0.05,
  vsPhysical: 0.05,
  vsTanks: 0.04,
  vsBurst: 0.02,
  vsHeal: 0.04,
  vsCrowdControl: 0.04,
};

export type Candidate = ItemFlags & { itemId: number; stats: Stat; pickRate: number };

/**
 * Pontuação da build adaptativa (regra documentada em docs/data-model.md):
 * base = limite inferior de Wilson (desempenho real no elo) + popularidade,
 * mais bônus quando o item responde ao draft inimigo.
 */
export function scoreItem(
  c: Candidate,
  enemy: DamageProfile,
): { score: number; reasons: DraftReason[] } {
  const reasons: DraftReason[] = [];
  let score = c.stats.winRateLow + 0.1 * c.pickRate;
  if (c.pickRate >= 0.3) reasons.push('popular');
  if (c.stats.seal !== 'baixa' && c.stats.winRateLow >= 0.5) reasons.push('strong');
  if (c.stats.seal === 'baixa') reasons.push('lowSample');

  for (const reason of draftMatchReasons(enemy, c)) {
    score += STAT_BONUS[reason] ?? 0;
    reasons.push(reason);
  }
  return { score, reasons };
}
