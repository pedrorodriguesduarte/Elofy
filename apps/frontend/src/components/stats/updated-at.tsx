import { useLocale, useTranslations } from 'next-intl';
import type { PartitionInfo } from '@elofy/shared';
import { dateTime, integer } from '@/lib/format';

export function UpdatedAt({ partition }: { partition: PartitionInfo }) {
  const t = useTranslations('stats');
  const locale = useLocale();
  return (
    <p className="text-xs text-ink-muted">
      {partition.updatedAt
        ? t('updatedAt', { date: dateTime(partition.updatedAt, locale) })
        : t('notUpdated')}
      {' · '}
      {t('matchesInSample', { count: integer(partition.totalMatches, locale) })}
    </p>
  );
}
