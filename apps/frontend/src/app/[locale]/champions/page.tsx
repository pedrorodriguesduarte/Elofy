import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ChampionGrid } from '@/components/champion/champion-grid';
import { ApiDown } from '@/components/ui/api-down';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'champions' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

export default async function ChampionsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('champions');
  const result = await attempt(api.getChampions(locale));
  if (!result.ok) return <ApiDown />;

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {result.data.champions.length === 0 ? (
        <EmptyState title={t('empty')} />
      ) : (
        <ChampionGrid champions={result.data.champions} />
      )}
    </PageShell>
  );
}
