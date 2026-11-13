import { ChevronDown, Search } from 'lucide-react';
import { RIOT_PLATFORMS } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { REGION_SHORT } from '@/lib/regions';
import { buttonClass } from '@/components/ui/button';

/** Busca por Riot ID: formulário GET (funciona sem JS) para /summoner. */
export function SummonerSearch({
  defaultRiotId = '',
  defaultPlatform = 'BR1',
  large = false,
}: {
  defaultRiotId?: string;
  defaultPlatform?: string;
  large?: boolean;
}) {
  const t = useTranslations('summoner');
  const regions = useTranslations('filters.platforms');
  const locale = useLocale();
  return (
    <form
      action={`/${locale}/summoner`}
      method="get"
      role="search"
      className="flex w-full max-w-2xl gap-2 mobile:flex-col"
    >
      <label className="sr-only" htmlFor="riotId">
        {t('riotId')}
      </label>
      <input
        id="riotId"
        name="riotId"
        required
        defaultValue={defaultRiotId}
        placeholder={t('placeholder')}
        maxLength={40}
        pattern="^.{3,16}#.{2,5}$"
        title={t('formatHint')}
        autoComplete="off"
        className={`flex-1 border border-line bg-surface px-4 text-ink placeholder:text-ink-faint ${large ? 'min-h-14 text-lg' : 'min-h-11 text-sm'}`}
      />
      <label className="sr-only" htmlFor="platform">
        {t('region')}
      </label>
      {/* Select nativo (o formulário GET funciona sem JS), no visual dos menus de filtro e com
          o nome da região, não o código da Riot (issue #82). */}
      <span className="relative inline-flex w-52 shrink-0 mobile:w-full">
        <select
          id="platform"
          name="platform"
          defaultValue={defaultPlatform}
          className={`w-full appearance-none border border-line bg-surface pr-9 pl-3 text-sm font-semibold text-ink hover:border-gold/60 focus:border-gold ${large ? 'min-h-14' : 'min-h-11'}`}
        >
          {RIOT_PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {regions(p)} ({REGION_SHORT[p]})
            </option>
          ))}
        </select>
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-ink-muted"
        >
          <ChevronDown size={14} />
        </span>
      </span>
      <button
        type="submit"
        className={buttonClass({ variant: 'primary', size: large ? 'lg' : 'md' })}
      >
        <Search aria-hidden size={large ? 18 : 16} />
        {t('search')}
      </button>
    </form>
  );
}
