'use client';

import type { Item } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { AssetIcon } from '@/components/champion/asset-icon';
import { cn } from '@/lib/cn';
import { integer } from '@/lib/format';
import { normalizeName } from '@/lib/text';

const CATEGORIES = [
  'Damage',
  'SpellDamage',
  'AttackSpeed',
  'CriticalStrike',
  'Armor',
  'SpellBlock',
  'Health',
  'Mana',
  'Boots',
  'LifeSteal',
  'AbilityHaste',
  'Consumable',
] as const;

function tierOf(item: Item): 'legendary' | 'epic' | 'basic' {
  if (item.depth >= 3 || (item.into.length === 0 && item.from.length > 0)) return 'legendary';
  if (item.depth === 2) return 'epic';
  return 'basic';
}

export function ItemBrowser({ items }: { items: Item[] }) {
  const t = useTranslations('items');
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<Item | null>(items[0] ?? null);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const filtered = useMemo(() => {
    const q = normalizeName(query);
    return items.filter(
      (i) => (!category || i.tags.includes(category)) && (!q || normalizeName(i.name).includes(q)),
    );
  }, [items, query, category]);

  const groups = (['legendary', 'epic', 'basic'] as const).map((tier) => ({
    tier,
    items: filtered.filter((i) => tierOf(i) === tier),
  }));
  const recipe = (ids: number[]) =>
    ids
      .map((id) => byId.get(id))
      .filter((i): i is Item => Boolean(i))
      .map((i) => (
        <button
          key={i.id}
          type="button"
          onClick={() => setSelected(i)}
          className="hover:opacity-80"
          title={i.name}
        >
          <AssetIcon asset={i} size={36} />
        </button>
      ));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-6 tablet:grid-cols-1">
      <div className="grid content-start gap-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('search')}
          aria-label={t('search')}
          className="min-h-11 max-w-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-faint"
        />
        <div className="flex flex-wrap gap-1">
          {[null, ...CATEGORIES].map((c) => (
            <button
              key={c ?? 'all'}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                'min-h-9 border px-3 text-xs',
                category === c
                  ? 'border-gold bg-gold/10 text-gold'
                  : 'border-line text-ink-muted hover:text-ink',
              )}
            >
              {c ? t(`categories.${c}`) : t('all')}
            </button>
          ))}
        </div>
        {groups.map(
          (g) =>
            g.items.length > 0 && (
              <section key={g.tier} className="grid gap-2">
                <h2 className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  {t(`tiers.${g.tier}`)} <span className="text-ink-faint">({g.items.length})</span>
                </h2>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
                  {g.items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        title={item.name}
                        className={cn(
                          'grid w-full justify-items-center gap-1 border p-1 transition hover:border-gold/60',
                          selected?.id === item.id ? 'border-gold' : 'border-transparent',
                        )}
                      >
                        <AssetIcon asset={item} size={48} />
                        <span className="tabular text-[10px] text-gold">
                          {item.goldTotal ?? ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ),
        )}
      </div>

      {selected && (
        <aside className="sticky top-20 grid h-fit gap-4 border border-line bg-surface-raised/80 p-5">
          <div className="flex items-center gap-3">
            <AssetIcon asset={selected} size={64} className="border border-gold/40" />
            <div>
              <h2 className="text-lg font-semibold">{selected.name}</h2>
              {selected.goldTotal !== null && (
                <p className="text-sm text-gold">
                  {t('gold', { gold: integer(selected.goldTotal, locale) })}
                </p>
              )}
            </div>
          </div>
          {selected.plaintext && <p className="text-sm text-ink-muted">{selected.plaintext}</p>}
          {selected.details && (
            <p className="text-sm leading-relaxed whitespace-pre-line">{selected.details}</p>
          )}
          {selected.from.length > 0 && (
            <div className="grid gap-2">
              <h3 className="text-xs text-ink-muted uppercase">{t('buildsFrom')}</h3>
              <div className="flex flex-wrap gap-2">{recipe(selected.from)}</div>
            </div>
          )}
          {selected.into.length > 0 && (
            <div className="grid gap-2">
              <h3 className="text-xs text-ink-muted uppercase">{t('buildsInto')}</h3>
              <div className="flex flex-wrap gap-2">{recipe(selected.into)}</div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
