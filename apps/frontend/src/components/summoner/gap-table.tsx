import {
  type Gap,
  LOWER_IS_BETTER,
  type PerformanceMetric,
  PERFORMANCE_METRICS,
} from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { decimal, integer, percent } from '@/lib/format';

export function formatMetric(metric: PerformanceMetric, value: number, locale: string): string {
  if (metric === 'killParticipation') return percent(value, locale, 0);
  if (metric === 'damagePerMin') return integer(Math.round(value), locale);
  return decimal(value, locale, metric === 'visionPerMin' ? 2 : 1);
}

/** Diferencial "gap para o próximo elo". */
export function GapTable({ gap }: { gap: Gap }) {
  const t = useTranslations();
  const locale = useLocale();
  const tierLabel = (tier: string) => t(`tiers.${tier}` as 'tiers.GOLD');
  const ref = gap.next ?? gap.current;
  const comparedTier = gap.nextTier ?? gap.currentTier;

  return (
    <div className="grid gap-3">
      {!gap.nextTier && <p className="text-xs text-ink-muted">{t('summoner.gap.apex')}</p>}
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="text-xs text-ink-muted uppercase">
            <tr>
              <th scope="col" className="sticky-col py-2 text-left font-medium">
                {t('summoner.gap.metric')}
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                {t('summoner.gap.you')}
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                {tierLabel(gap.currentTier)}
              </th>
              {gap.nextTier && (
                <th scope="col" className="py-2 text-right font-medium">
                  {tierLabel(gap.nextTier)}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {PERFORMANCE_METRICS.map((metric) => {
              const you = gap.you[metric];
              const target = ref?.[metric];
              const better =
                target === undefined
                  ? null
                  : LOWER_IS_BETTER.has(metric)
                    ? you <= target
                    : you >= target;
              return (
                <tr key={metric} className="border-t border-line">
                  <th scope="row" className="sticky-col py-2 text-left font-normal">
                    {t(`summoner.gap.metrics.${metric}`)}
                  </th>
                  <td
                    className={cn(
                      'tabular py-2 text-right font-semibold',
                      better === null ? '' : better ? 'text-win' : 'text-loss',
                    )}
                  >
                    {formatMetric(metric, you, locale)}
                    {better !== null && (
                      <span className="sr-only">
                        {' '}
                        ({better ? t('summoner.gap.better') : t('summoner.gap.worse')})
                      </span>
                    )}
                  </td>
                  <td className="tabular py-2 text-right text-ink-muted">
                    {gap.current ? formatMetric(metric, gap.current[metric], locale) : '—'}
                  </td>
                  {gap.nextTier && (
                    <td className="tabular py-2 text-right">
                      {gap.next ? formatMetric(metric, gap.next[metric], locale) : '—'}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!gap.current && !gap.next && (
        <p className="text-sm text-ink-muted">
          {t('summoner.gap.youOnly', { tier: tierLabel(comparedTier) })}
        </p>
      )}
      <p className="text-xs text-ink-faint">
        {t('summoner.gap.sample', { n: gap.currentSample })}
        {gap.nextTier ? ` · ${tierLabel(gap.nextTier)}: ${gap.nextSample}` : ''}
      </p>
    </div>
  );
}
