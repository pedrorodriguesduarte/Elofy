import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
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
      {/* A região vem do controle de região da página (FilterBar), não de um segundo seletor. */}
      <input type="hidden" name="platform" value={defaultPlatform} />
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
