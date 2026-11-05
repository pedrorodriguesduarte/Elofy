import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';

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
  // Só o que foi aberto e conferido na tela. O que depende de partidas fica em "pending".
  const points = [
    { text: t('draft'), href: '/draft' },
    { text: t('method'), href: '/method' },
    { text: t('calendar'), href: '/calendar' },
  ] as const;

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <p className="max-w-3xl border border-gold/40 bg-gold/10 p-4 text-sm leading-relaxed text-ink">
        {t('riot')}
      </p>
      <ul className="grid max-w-3xl gap-3">
        {points.map((point) => (
          <li key={point.href}>
            <Link
              href={point.href}
              className="block border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink hover:border-gold"
            >
              {point.text}
            </Link>
          </li>
        ))}
      </ul>
      <p className="max-w-3xl text-sm leading-relaxed text-ink">{t('pending')}</p>
    </PageShell>
  );
}
