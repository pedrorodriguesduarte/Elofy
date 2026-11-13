'use client';

import { ChevronRight } from 'lucide-react';
import type { TierListRow } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { ChampionLink } from '@/components/champion/champion-avatar';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { GradeBadge } from '@/components/stats/grade-badge';
import { WinRate } from '@/components/stats/win-rate';
import { RoleIcon } from '@/components/ui/role-icon';
import { cn } from '@/lib/cn';
import { integer, percent } from '@/lib/format';
import { type SortKey, sortRows, splitBySample } from '@/lib/tier-sort';

export function TierTable({
  rows,
  query,
  broadcast = false,
}: {
  rows: TierListRow[];
  query: Record<string, string>;
  broadcast?: boolean;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'grade', desc: true });
  const sorted = useMemo(() => sortRows(rows, sort.key, sort.desc), [rows, sort]);

  const header = (key: SortKey, label: string) => (
    <th
      scope="col"
      aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : 'none'}
      className="px-3 py-2 text-right font-medium"
    >
      <button
        type="button"
        onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : true }))}
        className={cn('min-h-11 hover:text-gold', sort.key === key && 'text-gold')}
        aria-label={t('tierList.sortBy', { column: label })}
      >
        {label} {sort.key === key ? (sort.desc ? '↓' : '↑') : ''}
      </button>
    </th>
  );

  const { graded, small } = splitBySample(sorted);

  const table = (list: TierListRow[], offset: number) => (
    // relative: os textos sr-only (position: absolute) dos selos ficam presos aqui; sem isso
    // escapam do contêiner e a página inteira rola para o lado em telas estreitas.
    <div className="relative overflow-x-auto border border-line mobile:hidden">
      <table
        className={cn(
          'w-full border-collapse text-ink',
          broadcast ? 'min-w-0 text-lg' : 'min-w-[860px] text-sm',
        )}
      >
        <thead className="bg-surface text-xs text-ink uppercase">
          <tr>
            <th scope="col" className="w-10 px-3 py-2 text-left font-medium">
              {t('tierList.rank')}
            </th>
            <th scope="col" className="sticky-col px-3 py-2 text-left font-medium">
              {t('tierList.champion')}
            </th>
            <th scope="col" className="px-3 py-2 text-left font-medium">
              {t('filters.role')}
            </th>
            {header('grade', t('stats.grade'))}
            {header('winRate', t('stats.winRate'))}
            {!broadcast && header('pickRate', t('stats.pickRate'))}
            {!broadcast && header('banRate', t('stats.banRate'))}
            {/* A amostra fica visível também na transmissão: todo número mostra o seu n. */}
            {header('games', t('stats.games'))}
            <th scope="col" className="px-3 py-2 text-right font-medium">
              {t('stats.confidence')}
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((row, i) => (
            <tr
              key={`${row.role}-${row.champion.id}`}
              className="border-t border-line hover:bg-white/[0.03]"
            >
              <td className="tabular px-3 py-1.5 text-ink">{offset + i + 1}</td>
              <td className="sticky-col px-3 py-1.5">
                <ChampionLink champion={row.champion} query={{ ...query, role: row.role }} />
              </td>
              <td className="px-3 py-1.5 text-ink">
                <span className="inline-flex items-center gap-2" title={t(`roles.${row.role}`)}>
                  <RoleIcon role={row.role} size={18} />
                  <span className="tablet:sr-only">{t(`roles.${row.role}`)}</span>
                </span>
              </td>
              <td className="px-3 py-1.5 text-right">
                <GradeBadge grade={row.grade} />
              </td>
              <td className="px-3 py-1.5">
                <div className="flex justify-end">
                  <WinRate stats={row.stats} />
                </div>
              </td>
              {!broadcast && (
                <td className="tabular px-3 py-1.5 text-right">{percent(row.pickRate, locale)}</td>
              )}
              {!broadcast && (
                <td className="tabular px-3 py-1.5 text-right">{percent(row.banRate, locale)}</td>
              )}
              <td className="tabular px-3 py-1.5 text-right text-ink">
                {integer(row.stats.games, locale)}
              </td>
              <td className="px-3 py-1.5 text-right">
                <ConfidenceBadge seal={row.stats.seal} games={row.stats.games} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // Celular (≤ 767 px): um cartão por campeão, com nota, vitória e amostra à vista (issue #78).
  const cards = (list: TierListRow[], offset: number) => (
    <ol className="hidden gap-2 mobile:grid">
      {list.map((row, i) => (
        <li
          key={`${row.role}-${row.champion.id}`}
          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border border-line bg-surface-raised/70 px-3 py-2"
        >
          <span className="tabular w-6 text-xs text-ink-muted">{offset + i + 1}</span>
          <div className="grid min-w-0 gap-1">
            <ChampionLink champion={row.champion} query={{ ...query, role: row.role }} />
            <span className="flex items-center gap-2 text-xs text-ink-muted">
              <RoleIcon role={row.role} size={14} />
              {t(`roles.${row.role}`)} · {integer(row.stats.games, locale)}{' '}
              {t('stats.games').toLowerCase()}
            </span>
          </div>
          <div className="grid justify-items-end gap-1">
            <div className="flex items-center gap-2">
              <WinRate stats={row.stats} />
              <GradeBadge grade={row.grade} />
            </div>
            <ConfidenceBadge seal={row.stats.seal} games={row.stats.games} />
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="grid gap-3">
      <p className="text-xs text-ink-muted">
        {t('tierList.sampleSplit', { graded: graded.length, small: small.length })}
      </p>
      {graded.length > 0 ? (
        <>
          {table(graded, 0)}
          {cards(graded, 0)}
        </>
      ) : (
        <p className="border-l-2 border-line px-3 py-2 text-sm text-ink-muted">
          {t('tierList.noneGraded')}
        </p>
      )}
      {small.length > 0 && (
        <details className="group grid gap-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border border-line px-3 text-sm text-ink-muted hover:border-gold/60 hover:text-ink [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="transition group-open:rotate-90">
              <ChevronRight size={16} />
            </span>
            {t('tierList.smallSample', { n: small.length })}
          </summary>
          <div className="mt-3 grid gap-3">
            {table(small, graded.length)}
            {cards(small, graded.length)}
          </div>
        </details>
      )}
    </div>
  );
}
