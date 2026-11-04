import { useTranslations } from 'next-intl';
import { EmptyState } from './empty-state';
import { PageShell } from './page-header';

export function ApiDown() {
  const t = useTranslations('common');
  return (
    <PageShell>
      <EmptyState title={t('error')}>{t('apiDown')}</EmptyState>
    </PageShell>
  );
}
