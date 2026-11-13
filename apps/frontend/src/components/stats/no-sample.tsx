import { type PartitionInfo } from '@elofy/shared';
import { getLocale, getTranslations } from 'next-intl/server';
import { EmptyState } from '@/components/ui/empty-state';
import { dateTime } from '@/lib/format';
import { noSampleReason, regionUpdatedAt } from '@/lib/no-sample';

/** Estado vazio que diz qual recorte ainda não tem amostra (região, elo ou patch). */
export async function NoSample({
  partitions,
  filters,
}: {
  partitions: PartitionInfo[];
  filters: {
    platform?: string | undefined;
    queue?: string | undefined;
    tier?: string | undefined;
    patch?: string | undefined;
  };
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const reason = noSampleReason(partitions, filters);
  const region = (code: string) => t(`filters.platforms.${code}` as 'filters.platforms.BR1');
  const tier = (code: string) => t(`tiers.${code}` as 'tiers.GOLD');
  const title =
    reason.kind === 'region'
      ? t('noSample.region', { region: region(reason.platform) })
      : reason.kind === 'tier'
        ? t('noSample.tier', { tier: tier(reason.tier), region: region(reason.platform) })
        : reason.kind === 'patch'
          ? t('noSample.patch', { patch: reason.patch, region: region(reason.platform) })
          : t('tierList.empty');
  // Região escolhida sem partidas: amostra zero e a hora da própria região (nunca a do BR).
  const platform = filters.platform ?? 'BR1';
  const updatedAt = regionUpdatedAt(partitions, platform, filters.queue);
  return (
    <EmptyState title={title}>
      {reason.kind === 'filter' ? t('tierList.emptyHint') : t('noSample.hint')}
      {reason.kind !== 'filter' && (
        <p className="tabular mt-3 text-xs text-ink-muted">
          {t('stats.matchesInSample', { count: 0 })}
          {' · '}
          {updatedAt
            ? t('stats.updatedAt', { date: dateTime(updatedAt, locale) })
            : t('stats.notUpdated')}
        </p>
      )}
    </EmptyState>
  );
}
