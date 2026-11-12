import type { OverviewRow } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { integer, percent } from '@/lib/format';
import { computeConfidence } from '@elofy/shared';

export type Metric = 'winRate' | 'banRate' | 'pickRate' | 'delta';

function value(row: OverviewRow, metric: Metric, locale: string): string {
  if (metric === 'delta')
    return `${(row.delta ?? 0) > 0 ? '+' : ''}${((row.delta ?? 0) * 100).toFixed(1)} p.p.`;
  if (metric === 'winRate') return percent(row.stats.winRate, locale);
  return percent(row[metric], locale);
}

/** Ranking compacto (estilo leagueofgraphs): retrato, nome, rota, valor e barra. */
export function OverviewList({
  title,
  hint,
  rows,
  metric,
  accent = 'gold',
  empty,
  sampleMatches,
}: {
  title: ReactNode;
  hint?: string;
  rows: OverviewRow[];
  metric: Metric;
  accent?: 'gold' | 'loss' | 'arc' | 'win';
  empty?: string;
  /**
   * Partidas da partição. Escolha e banimento são taxas sobre TODAS as partidas, não sobre os
   * jogos do campeão: com isto, a amostra e o selo mostrados são os da própria taxa (issue #83).
   */
  sampleMatches?: number | undefined;
}) {
  const share = (metric === 'pickRate' || metric === 'banRate') && sampleMatches !== undefined;
  const t = useTranslations();
  const locale = useLocale();
  const max = Math.max(
    ...rows.map((r) =>
      metric === 'delta'
        ? Math.abs(r.delta ?? 0)
        : metric === 'winRate'
          ? r.stats.winRate
          : r[metric],
    ),
    0.0001,
  );
  const bar = { gold: 'bg-gold', loss: 'bg-loss', arc: 'bg-arc', win: 'bg-win' }[accent];
  const text = { gold: 'text-gold', loss: 'text-loss', arc: 'text-arc', win: 'text-win' }[accent];

  return (
    <section className="grid content-start gap-3 border border-line bg-surface-raised/70 p-4">
      <header>
        <h2 className="text-sm font-semibold tracking-[0.12em] text-ink uppercase">{title}</h2>
        {hint && <p className="text-xs text-ink-faint">{hint}</p>}
      </header>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">{empty}</p>
      ) : (
        <ol className="grid gap-1.5">
          {rows.map((r, i) => {
            const raw =
              metric === 'delta'
                ? Math.abs(r.delta ?? 0)
                : metric === 'winRate'
                  ? r.stats.winRate
                  : r[metric];
            return (
              <li key={`${r.champion.id}-${r.role ?? 'x'}`} className="flex items-center gap-2">
                <Link
                  href={{
                    pathname: `/champions/${r.champion.slug}`,
                    query: r.role ? { role: r.role } : {},
                  }}
                  className="group grid min-w-0 flex-1 grid-cols-[18px_32px_1fr_auto] items-center gap-2.5 py-0.5 text-ink hover:text-gold"
                >
                  <span className="tabular text-xs text-ink-faint">{i + 1}</span>
                  <AssetIcon
                    asset={r.champion}
                    size={32}
                    className="border border-line group-hover:border-gold/60"
                  />
                  <span className="grid min-w-0 gap-1">
                    <span className="flex items-center gap-1.5 truncate text-sm font-medium">
                      {r.champion.name}
                      {r.role && (
                        <RoleIcon
                          role={r.role}
                          size={13}
                          className="text-ink-faint"
                          title={t(`roles.${r.role}`)}
                        />
                      )}
                    </span>
                    <span aria-hidden className="h-1 w-full bg-white/5">
                      <span
                        className={cn('block h-1', bar)}
                        style={{ width: `${(raw / max) * 100}%` }}
                      />
                    </span>
                  </span>
                  <span className="grid justify-items-end">
                    <span className={cn('tabular text-sm font-semibold', text)}>
                      {value(r, metric, locale)}
                    </span>
                    <span className="text-[10px] text-ink-faint">
                      {share
                        ? t('dash.ofMatches', { n: integer(sampleMatches, locale) })
                        : t('dash.games', { n: integer(r.stats.games, locale) })}
                    </span>
                  </span>
                </Link>
                {share ? (
                  <ConfidenceBadge
                    seal={
                      computeConfidence(Math.round(r[metric] * sampleMatches), sampleMatches).seal
                    }
                    games={sampleMatches}
                  />
                ) : (
                  <ConfidenceBadge seal={r.stats.seal} games={r.stats.games} />
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
