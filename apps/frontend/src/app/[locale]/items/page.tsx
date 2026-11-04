import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ItemBrowser } from '@/components/items/item-browser';
import { ApiDown } from '@/components/ui/api-down';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'items' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

export default async function ItemsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const result = await attempt(api.getItems(locale));
  if (!result.ok) return <ApiDown />;
  return (
    <PageShell>
      <PageHeader
        title={t('items.title')}
        subtitle={t('items.subtitle')}
        aside={
          result.data.version && (
            <span className="text-xs text-ink-muted">Data Dragon {result.data.version}</span>
          )
        }
      />
      {result.data.items.length === 0 ? (
        <EmptyState title={t('items.empty')} />
      ) : (
        <ItemBrowser items={result.data.items} />
      )}
    </PageShell>
  );
}
