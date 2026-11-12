import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { LocaleSwitcher } from './locale-switcher';
import { SiteNav } from './site-nav';

const PATCH_NOTES_LOCALE: Record<string, string> = { 'pt-BR': 'pt-br', en: 'en-us', es: 'es-es' };

export async function SiteHeader() {
  const t = await getTranslations('nav');
  const locale = await getLocale();
  const meta = await attempt(api.getMetaFilters());
  const patch = meta.ok ? meta.data.currentPatch : null;

  return (
    <header className="sticky top-0 z-20 border-b border-gold/25 bg-background/80 shadow-[0_8px_24px_rgb(1_1_12/45%)] backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-8 py-2 tablet:px-5 mobile:px-4">
        <div className="flex shrink-0 items-center gap-3">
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
          {patch && (
            <a
              href={`https://www.leagueoflegends.com/${PATCH_NOTES_LOCALE[locale] ?? 'pt-br'}/news/game-updates/`}
              target="_blank"
              rel="noreferrer"
              title={t('patchNotes')}
              className="border border-gold/50 bg-gold/10 px-2 py-1 text-[11px] font-bold tracking-wider text-gold hover:bg-gold hover:text-background mobile:hidden"
            >
              {t('patch', { patch })}
            </a>
          )}
        </div>

        {/* Desktop: uma linha só (issue #75). Tablet e celular usam o ☰. */}
        <nav
          aria-label={t('main')}
          className="flex min-w-0 flex-1 items-center justify-center gap-1 tablet:hidden"
        >
          <SiteNav variant="bar" />
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <form action={`/${locale}/summoner`} method="get" role="search" className="tablet:hidden">
            <input
              name="riotId"
              placeholder={t('searchShort')}
              aria-label={t('searchPlaceholder')}
              title={t('searchPlaceholder')}
              maxLength={40}
              className="min-h-11 w-48 border border-line bg-surface px-3 text-xs text-ink outline-none placeholder:text-ink-faint focus:border-gold"
            />
          </form>
          <LocaleSwitcher current={locale} label={t('language')} />
          {/* Menu sem JavaScript: <details> abre/fecha nativamente. */}
          <details className="relative hidden tablet:block">
            <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center border border-line px-3 text-sm text-ink hover:border-gold/60">
              <span aria-hidden>☰</span>
              <span className="sr-only">{t('menu')}</span>
            </summary>
            <div className="absolute right-0 mt-2 grid w-72 max-w-[calc(100vw-2rem)] gap-2 border border-gold/30 bg-surface-raised py-2 shadow-xl">
              {/* No tablet e no celular, a busca e o patch moram aqui dentro. */}
              <form action={`/${locale}/summoner`} method="get" role="search" className="px-4">
                <input
                  name="riotId"
                  placeholder={t('searchPlaceholder')}
                  aria-label={t('searchPlaceholder')}
                  maxLength={40}
                  className="min-h-11 w-full border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-gold"
                />
              </form>
              <nav aria-label={t('main')} className="grid">
                <SiteNav variant="menu" />
              </nav>
              {patch && (
                <a
                  href={`https://www.leagueoflegends.com/${PATCH_NOTES_LOCALE[locale] ?? 'pt-br'}/news/game-updates/`}
                  target="_blank"
                  rel="noreferrer"
                  className="mx-4 inline-flex min-h-11 items-center justify-center border border-gold/50 bg-gold/10 px-2 text-xs font-bold tracking-wider text-gold"
                >
                  {t('patch', { patch })} · {t('patchNotes')}
                </a>
              )}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
