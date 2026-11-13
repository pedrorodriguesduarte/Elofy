'use client';

import { X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useId, useMemo, useState } from 'react';
import { AssetIcon } from '@/components/champion/asset-icon';
import { usePathname, useRouter } from '@/i18n/navigation';
import { searchChampions } from '@/lib/champion-search';

export type ChampionOption = { slug: string; name: string; image: string | null };

/**
 * Escolha de campeão por busca: a lista só aparece depois que a pessoa digita.
 * Escolhido, mostra foto e nome, com botão para limpar. O valor fica na URL (`param`).
 */
export function ChampionPicker({
  options,
  value,
  param,
  label,
  placeholder,
  extra,
}: {
  options: ChampionOption[];
  value?: string | undefined;
  param: string;
  label: string;
  placeholder: string;
  extra?: Record<string, string> | undefined;
}) {
  const t = useTranslations('filters');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const listId = useId();
  const [query, setQuery] = useState('');
  const selected = options.find((c) => c.slug === value);
  const results = useMemo(() => searchChampions(options, query), [options, query]);

  const go = (slug: string | null) => {
    const next: Record<string, string> = { ...extra, ...Object.fromEntries(params.entries()) };
    if (slug) next[param] = slug;
    else delete next[param];
    setQuery('');
    router.push({ pathname, query: next }, { scroll: false });
  };

  if (selected) {
    return (
      <div className="grid gap-1">
        <span className="text-xs text-ink-muted">{label}</span>
        <div className="flex min-h-11 items-center gap-2 border border-gold bg-gold/10 pr-1 pl-1 text-sm text-gold">
          <AssetIcon asset={selected} size={36} />
          <span className="truncate pr-2 font-semibold">{selected.name}</span>
          <button
            type="button"
            onClick={() => go(null)}
            aria-label={t('clearChoice', { name: selected.name })}
            className="ml-auto inline-flex min-h-9 min-w-9 items-center justify-center text-ink-muted hover:text-ink"
          >
            <X aria-hidden size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative grid gap-1">
      <label className="grid gap-1 text-xs text-ink-muted">
        {label}
        <input
          type="search"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) {
              event.preventDefault();
              go(results[0].slug);
            }
            if (event.key === 'Escape') setQuery('');
          }}
          placeholder={placeholder}
          className="min-h-11 w-56 border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-gold mobile:w-full"
        />
      </label>
      {query.trim() !== '' && (
        <div className="absolute top-full left-0 z-30 mt-1 w-[min(18rem,calc(100vw-2rem))] border border-line bg-surface p-1 shadow-[0_12px_40px_rgb(0_0_0/45%)]">
          {results.length === 0 ? (
            <p className="px-2 py-3 text-sm text-ink-muted">{t('opponentEmpty')}</p>
          ) : (
            <ul id={listId} role="listbox" className="grid max-h-80 gap-0.5 overflow-y-auto">
              {results.map((c) => (
                <li key={c.slug} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onClick={() => go(c.slug)}
                    className="flex min-h-11 w-full items-center gap-3 px-2 text-left text-sm text-ink hover:bg-white/5"
                  >
                    <AssetIcon asset={c} size={32} />
                    <span className="truncate">{c.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
