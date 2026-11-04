import type { BuildOption, Stat } from '@elofy/shared';
import { percent } from './format';

export type ExplainKind = 'keystone' | 'spells' | 'item' | 'core_build';
type Translate = (key: string, values?: Record<string, string | number>) => string;

/** Limiares (em pontos percentuais de vitória) para chamar algo de acima/abaixo da média. */
export const EXPLAIN_DIFF = 0.02;
export const EXPLAIN_POPULAR = 0.4;
export const EXPLAIN_NICHE = 0.05;

/**
 * Diferencial "Por quê?": explicação curta, baseada só nos dados da própria
 * opção comparados à média do campeão na mesma função/elo/patch.
 */
export function explainOption(
  t: Translate,
  kind: ExplainKind,
  option: BuildOption,
  base: Stat | null,
  locale: string,
): string | null {
  const parts: string[] = [];
  const pick = percent(option.pickRate, locale, 0);

  if (option.pickRate >= EXPLAIN_POPULAR) parts.push(t('why.popular', { pick }));
  else if (option.pickRate < EXPLAIN_NICHE) parts.push(t('why.niche', { pick }));
  else parts.push(t('why.common', { pick }));

  if (base && option.stats.seal !== 'baixa') {
    const diff = option.stats.winRate - base.winRate;
    const values = { diff: (Math.abs(diff) * 100).toFixed(1), base: percent(base.winRate, locale) };
    if (diff >= EXPLAIN_DIFF) parts.push(t('why.above', values));
    else if (diff <= -EXPLAIN_DIFF) parts.push(t('why.below', values));
    else parts.push(t('why.even', values));
  }

  if (option.stats.seal === 'baixa') parts.push(t('why.lowSample', { n: option.stats.games }));
  parts.push(t(`why.kind.${kind}`));
  return parts.join(' ');
}
