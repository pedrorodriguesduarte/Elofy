'use client';

import type { ChampionListResponse } from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { normalizeName } from '@/lib/text';
import { AssetIcon } from './asset-icon';

export function ChampionGrid({ champions }: { champions: ChampionListResponse['champions'] }) {
  const t = useTranslations('champions');
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = normalizeName(query);
    return q
      ? champions.filter(
          (c) => normalizeName(c.name).includes(q) || normalizeName(c.slug).includes(q),
        )
      : champions;
  }, [champions, query]);

  return (
    <div className="grid gap-5">
      <label className="grid max-w-md gap-1 text-xs text-ink-muted">
        {t('search')}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="min-h-11 border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-faint"
        />
      </label>
      {filtered.length === 0 ? (
        <p className="text-sm text-ink-muted">{t('noResults')}</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3 mobile:grid-cols-[repeat(auto-fill,minmax(84px,1fr))]">
          {filtered.map((c) => (
            <li key={c.id}>
              <Link
                href={`/champions/${c.slug}`}
                className="group grid justify-items-center gap-2 border border-transparent p-2 text-center text-xs text-ink hover:border-gold/50"
              >
                <AssetIcon asset={c} size={64} className="transition group-hover:scale-105" />
                <span className="line-clamp-1">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
