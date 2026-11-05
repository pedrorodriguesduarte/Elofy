import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader, PageShell } from '@/components/ui/page-header';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'whyPage' });
  return { title: `${t('title')} · Elofy` };
}

export default async function WhyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('whyPage');
  const points = [t('sample'), t('why'), t('draft'), t('gap'), t('br')] as const;

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <p className="max-w-3xl border border-gold/40 bg-gold/10 p-4 text-sm leading-relaxed text-ink">
        {t('riot')}
      </p>
      <ul className="grid max-w-3xl gap-3">
        {points.map((point) => (
          <li
            key={point}
            className="border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink"
          >
            {point}
          </li>
        ))}
      </ul>
      <p className="max-w-3xl text-sm leading-relaxed text-ink">{t('unverified')}</p>
    </PageShell>
  );
}
