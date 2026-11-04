import { type DamageProfile, type DraftReason, type Stat } from '@elofy/shared';
import { type ChampionInfo } from '../stats/catalog';

export type ProfileInput = { info: ChampionInfo | null; tags: string[] };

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
    known: known.length,
  };
}

/** Limiar para dizer que um time é "majoritariamente" de um tipo de dano. */
export const HEAVY_SHARE = 0.6;
export const TANKS_THRESHOLD = 2;

export type Candidate = { itemId: number; tags: string[]; stats: Stat; pickRate: number };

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

  const has = (...tags: string[]) => tags.some((t) => c.tags.includes(t));
  if (enemy.known > 0) {
    if (enemy.magic >= HEAVY_SHARE && has('SpellBlock')) {
      score += 0.05;
      reasons.push('vsMagic');
    }
    if (enemy.physical >= HEAVY_SHARE && has('Armor')) {
      score += 0.05;
      reasons.push('vsPhysical');
    }
    if (enemy.tanks >= TANKS_THRESHOLD && has('ArmorPenetration', 'MagicPenetration')) {
      score += 0.04;
      reasons.push('vsTanks');
    }
    if (enemy.assassins >= 2 && has('Health')) {
      score += 0.02;
      reasons.push('vsBurst');
    }
  }
  return { score, reasons };
}
