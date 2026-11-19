'use client';

import { type ChampionListResponse, type Role, ROLES } from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { RoleIcon } from '@/components/ui/role-icon';
import { cn } from '@/lib/cn';
import { visibleChampions } from '@/lib/draft-filter';
import { AssetIcon } from './asset-icon';

export function ChampionGrid({ champions }: { champions: ChampionListResponse['champions'] }) {
  const t = useTranslations('champions');
  const roles = useTranslations('roles');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<Role | null>(null);
  // Mesma regra do draft: busca ignora a função; sem rota conhecida aparece em todas, no fim.
  const filtered = useMemo(
    () => visibleChampions(champions, query, role),
    [champions, query, role],
  );

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid w-full max-w-md gap-1 text-xs text-ink-muted">
          {t('search')}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="min-h-11 border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-faint"
          />
        </label>
        <div role="group" aria-label={roles('ALL')} className="flex flex-wrap gap-1">
          {([null, ...ROLES] as (Role | null)[]).map((r) => {
            const active = role === r;
            return (
              <button
                key={r ?? 'ALL'}
                type="button"
                aria-pressed={active}
                title={roles(r ?? 'ALL')}
                onClick={() => setRole(r)}
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 border px-3 text-sm transition',
                  active
                    ? 'border-gold bg-gold/10 text-gold'
                    : 'border-line text-ink-muted hover:border-gold/50 hover:text-ink',
                )}
              >
                <RoleIcon role={r ?? 'ALL'} size={18} />
                <span className="tablet:sr-only">{roles(r ?? 'ALL')}</span>
              </button>
            );
          })}
        </div>
      </div>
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
