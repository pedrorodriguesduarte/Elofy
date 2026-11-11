import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

type PageProps = { params: Promise<{ locale: string }> };
type Section = { title: string; body: string };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'privacy' });
  return { title: `${t('title')} · Elofy` };
}

/** Política de privacidade (issue #54): o que o código faz hoje, nos 3 idiomas. */
export default async function PrivacyPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('privacy');
  const raw: unknown = t.raw('sections');
  const sections = Array.isArray(raw) ? (raw as Section[]) : [];

  return (
    <article className="mx-auto grid max-w-3xl gap-6 px-8 py-12 tablet:px-5 mobile:px-4">
      <h1 className="text-3xl font-semibold text-gold">{t('title')}</h1>
      <p role="note" className="border-l-2 border-gold bg-gold/10 px-4 py-3 text-sm text-ink">
        {t('draft')}
      </p>
      {sections.map((section) => (
        <section key={section.title} className="grid gap-2">
          <h2 className="text-lg font-semibold text-ink">{section.title}</h2>
          <p className="text-sm leading-relaxed text-ink-muted">{section.body}</p>
        </section>
      ))}
      <p className="text-xs text-ink-faint">{t('updated')}</p>
    </article>
  );
}
