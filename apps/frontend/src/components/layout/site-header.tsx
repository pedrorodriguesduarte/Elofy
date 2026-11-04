import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';

const NAV = [
  ['/tier-list', 'tierList'],
  ['/champions', 'champions'],
  ['/items', 'items'],
  ['/runes', 'runes'],
  ['/summoner', 'summoner'],
  ['/draft', 'draft'],
  ['/calendar', 'calendar'],
] as const;

export async function SiteHeader() {
  const t = await getTranslations('nav');
  const locale = await getLocale();

  const links = (className: string) =>
    NAV.map(([href, key]) => (
      <Link key={href} href={href} className={className}>
        {t(key)}
      </Link>
    ));

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-background/85 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-6 px-8 py-3 tablet:px-5 mobile:px-4">
        <Link href="/" className="inline-flex min-h-11 items-center" aria-label="Elofy">
          <Image
            src="/brand/logo.jpg"
            alt="Elofy"
            width={180}
            height={48}
            priority
            className="h-10 w-auto mobile:h-8"
          />
        </Link>

        <nav
          aria-label={t('main')}
          className="flex items-center gap-6 text-sm text-ink-muted tablet:hidden"
        >
          {links('hover:text-gold')}
        </nav>

        <div className="flex items-center gap-3">
          <LocaleSwitcher current={locale} label={t('language')} />
          {/* Menu sem JavaScript: <details> abre/fecha nativamente. */}
          <details className="relative hidden tablet:block">
            <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center border border-line px-3 text-sm text-ink">
              <span aria-hidden>☰</span>
              <span className="sr-only">{t('menu')}</span>
            </summary>
            <nav
              aria-label={t('main')}
              className="absolute right-0 mt-2 grid w-56 border border-line bg-surface-raised py-2 shadow-xl"
            >
              {links('flex min-h-11 items-center px-4 text-ink hover:bg-white/5 hover:text-gold')}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
