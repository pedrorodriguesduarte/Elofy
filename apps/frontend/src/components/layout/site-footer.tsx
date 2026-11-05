import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export async function SiteFooter() {
  const t = await getTranslations('footer');
  const legalPt = t('legalPt');

  return (
    <footer className="border-t border-line bg-black/40">
      <div className="mx-auto grid w-full max-w-[1440px] gap-3 px-8 py-8 tablet:px-5 mobile:px-4">
        <p className="max-w-4xl text-xs leading-relaxed text-ink-muted">{t('legal')}</p>
        {legalPt && <p className="max-w-4xl text-xs leading-relaxed text-ink-muted">{legalPt}</p>}
        <p className="text-xs text-ink-faint">
          {t('data')} {t('noMmr')}
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/method"
            className="inline-flex min-h-11 items-center text-sm text-arc hover:text-gold"
          >
            {t('method')}
          </Link>
          <Link
            href="/why"
            className="inline-flex min-h-11 items-center text-sm text-arc hover:text-gold"
          >
            {t('whyElofy')}
          </Link>
          <Link
            href="/legal/privacy"
            className="inline-flex min-h-11 items-center text-sm text-arc hover:text-gold"
          >
            {t('privacy')}
          </Link>
        </div>
      </div>
    </footer>
  );
}
