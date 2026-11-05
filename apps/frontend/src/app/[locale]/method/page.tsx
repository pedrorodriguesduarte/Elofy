import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';
import { dateTime, integer } from '@/lib/format';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'calc' });
  return { title: `${t('title')} · Elofy` };
}

export default async function MethodPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('calc');
  const status = await attempt(api.getStatus());

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <section className="grid max-w-3xl gap-2">
        <h2 className="text-lg font-semibold text-ink">{t('sourcesTitle')}</h2>
        <p className="text-sm leading-relaxed text-ink">{t('sources')}</p>
      </section>
      <section className="grid max-w-3xl gap-2">
        <h2 className="text-lg font-semibold text-ink">{t('wilsonTitle')}</h2>
        <p className="text-sm leading-relaxed text-ink">{t('wilson')}</p>
      </section>
      <section className="grid max-w-3xl gap-2">
        <h2 className="text-lg font-semibold text-ink">{t('freshTitle')}</h2>
        <p className="text-sm leading-relaxed text-ink">{t('fresh')}</p>
        {status.ok ? (
          <ul className="grid gap-1 text-sm text-ink">
            <li>{t('patch', { patch: status.data.currentPatch ?? '—' })}</li>
            <li>
              {status.data.lastAggregationAt
                ? t('updated', { when: dateTime(status.data.lastAggregationAt, locale) })
                : t('noAggregation')}
            </li>
            <li>{t('matches', { n: integer(status.data.matches, locale) })}</li>
          </ul>
        ) : (
          <p className="text-sm text-ink">{t('noAggregation')}</p>
        )}
      </section>
    </PageShell>
  );
}
