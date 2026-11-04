import type { BuildOption } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { WinRate } from '@/components/stats/win-rate';
import { integer, percent } from '@/lib/format';
import { AssetIcon } from './asset-icon';

/** Lista de opções (runa, feitiço, item...) com escolha, vitória e amostra. */
export function BuildOptionList({
  options,
  separator,
  renderKey,
  explain,
  emptyHint,
}: {
  options: BuildOption[];
  separator?: string;
  renderKey?: (key: string) => ReactNode;
  explain?: (option: BuildOption) => string | null;
  emptyHint?: string;
}) {
  const t = useTranslations();
  const locale = useLocale();
  if (options.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        {t('champion.noBuildData')} {emptyHint}
      </p>
    );
  }
  return (
    <ul className="grid gap-2">
      {options.map((o) => {
        const why = explain?.(o);
        return (
          <li
            key={o.key}
            className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-t border-line pt-2 first:border-0 first:pt-0 mobile:grid-cols-[1fr_auto]"
          >
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {renderKey
                  ? renderKey(o.key)
                  : o.parts.map((p, i) => (
                      <span key={`${p.id}-${i}`} className="inline-flex items-center gap-1.5">
                        {i > 0 && separator && <span className="text-ink-faint">{separator}</span>}
                        <AssetIcon asset={p} size={30} />
                      </span>
                    ))}
              </div>
              {o.parts.length > 0 && (
                <span className="text-xs text-ink-muted">
                  {o.parts.map((p) => p.name).join(' · ')}
                </span>
              )}
              {why && (
                <details className="text-xs text-ink-muted">
                  <summary className="cursor-pointer text-arc hover:text-gold">
                    {t('champion.why')}
                  </summary>
                  <p className="mt-1 max-w-prose">{why}</p>
                </details>
              )}
            </div>
            <div className="text-right text-xs">
              <WinRate stats={o.stats} compact />
              <span className="tabular text-ink-muted">{percent(o.pickRate, locale)}</span>
            </div>
            <div className="grid justify-items-end gap-1 text-xs mobile:col-span-2 mobile:flex mobile:justify-end">
              <ConfidenceBadge seal={o.stats.seal} games={o.stats.games} />
              <span className="tabular text-ink-faint">n = {integer(o.stats.games, locale)}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function SkillKey({ value }: { value: string }) {
  return (
    <span className="inline-flex gap-1">
      {value.split(/(>)/).map((part, i) =>
        part === '>' ? (
          <span key={i} className="text-ink-faint">
            ›
          </span>
        ) : (
          [...part].map((letter, j) => (
            <span
              key={`${i}-${j}`}
              className="inline-flex h-7 w-7 items-center justify-center border border-arc/40 bg-arc/10 text-sm font-bold text-arc"
            >
              {letter}
            </span>
          ))
        ),
      )}
    </span>
  );
}
