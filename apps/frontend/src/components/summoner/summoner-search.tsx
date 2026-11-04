import { RIOT_PLATFORMS } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';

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
      <label className="sr-only" htmlFor="platform">
        {t('region')}
      </label>
      <select
        id="platform"
        name="platform"
        defaultValue={defaultPlatform}
        className="min-h-11 border border-line bg-surface px-3 text-sm text-ink"
      >
        {RIOT_PLATFORMS.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className={`bg-gold px-6 font-semibold text-background hover:bg-gold-highlight ${large ? 'min-h-14' : 'min-h-11 text-sm'}`}
      >
        {t('search')}
      </button>
    </form>
  );
}
