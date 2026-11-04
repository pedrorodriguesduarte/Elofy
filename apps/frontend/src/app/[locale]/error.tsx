'use client';

import { useTranslations } from 'next-intl';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('common');
  return (
    <div className="mx-auto max-w-xl px-8 py-20 text-center">
      <h1 className="text-2xl font-semibold text-ink">{t('error')}</h1>
      <p className="mt-2 text-ink-muted">{t('errorText')}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 min-h-11 bg-gold px-5 text-sm font-semibold text-background"
      >
        {t('retry')}
      </button>
    </div>
  );
}
