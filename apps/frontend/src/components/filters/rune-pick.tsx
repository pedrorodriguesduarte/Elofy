'use client';

import { useTranslations } from 'next-intl';
import { ChampionPicker, type ChampionOption } from './champion-picker';

/** Escolhe o campeão cuja página de runas será marcada na árvore. A URL guarda a escolha. */
export function RunePick({
  champions,
  value,
}: {
  champions: ChampionOption[];
  value?: string | undefined;
}) {
  const t = useTranslations('runes');
  return (
    <ChampionPicker
      param="champion"
      label={t('pick')}
      placeholder={t('pickPlaceholder')}
      options={champions}
      value={value}
    />
  );
}
