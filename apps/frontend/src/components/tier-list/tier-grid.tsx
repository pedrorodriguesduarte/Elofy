'use client';

import type { TierListRow } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { AssetIcon } from '@/components/champion/asset-icon';
import { Hint } from '@/components/ui/hint';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { integer, percent } from '@/lib/format';
import { groupByGrade, TIER_GRADES } from '@/lib/tier-sort';

const LABEL: Record<string, string> = {
  S: 'bg-gold text-background',
  A: 'bg-gold-deep/80 text-background',
  B: 'bg-arc/70 text-background',
  C: 'bg-white/15 text-ink',
  D: 'bg-loss/30 text-ink',
};

/**
 * Tier list no formato clássico: uma linha por nota (S a D) com os retratos.
 * Os números (vitória, partidas, selo) ficam no balão de cada retrato e na tabela abaixo.
 */
export function TierGrid({ rows, query }: { rows: TierListRow[]; query: Record<string, string> }) {
  const t = useTranslations();
  const locale = useLocale();
  const groups = groupByGrade(rows);

  return (
    <div className="grid border border-line">
      {TIER_GRADES.map((grade) => {
        const list = groups.get(grade) ?? [];
        return (
          <section
            key={grade}
            aria-label={`${t('stats.grade')} ${grade}`}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] border-b border-line last:border-b-0 mobile:grid-cols-[3rem_minmax(0,1fr)]"
          >
            <div
              className={cn(
                'grid place-items-center text-3xl font-black mobile:text-2xl',
                LABEL[grade],
              )}
            >
              {grade}
            </div>
            <ul className="flex min-h-20 flex-wrap items-center gap-2 bg-surface/60 p-3">
              {list.length === 0 && (
                <li className="text-xs text-ink-faint">{t('tierList.gridEmpty')}</li>
              )}
              {list.map((row) => (
                <li key={`${row.role}-${row.champion.id}`}>
                  <Hint
                    label={
                      <span className="grid gap-0.5">
                        <strong className="text-gold">{row.champion.name}</strong>
                        <span>
                          {t(`roles.${row.role}`)} · {t('stats.winRate')}{' '}
                          {percent(row.stats.winRate, locale)}
                        </span>
                        <span>
                          {integer(row.stats.games, locale)} {t('stats.games').toLowerCase()} ·{' '}
                          {t(`stats.seal.${row.stats.seal}`)}
                        </span>
                      </span>
                    }
                  >
                    <Link
                      href={{
                        pathname: `/champions/${row.champion.slug}`,
                        query: { ...query, role: row.role },
                      }}
                      className="group relative block border border-line transition hover:-translate-y-0.5 hover:border-gold focus-visible:border-gold"
                    >
                      <AssetIcon asset={row.champion} size={56} className="block mobile:size-11" />
                      {/* Nome no texto da página (leitor de tela e Ctrl+F); o retrato é decorativo aqui. */}
                      <span className="sr-only">
                        {row.champion.name}, {t(`roles.${row.role}`)}
                      </span>
                      <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center border border-line bg-background">
                        <RoleIcon role={row.role} size={12} />
                      </span>
                    </Link>
                  </Hint>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
