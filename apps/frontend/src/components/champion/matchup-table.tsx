import type { Matchup } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { WinRate } from '@/components/stats/win-rate';
import { integer } from '@/lib/format';
import { ChampionLink } from './champion-avatar';

export function MatchupTable({
  title,
  matchups,
  query,
}: {
  title: string;
  matchups: Matchup[];
  query: Record<string, string>;
}) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-ink">{title}</h3>
      {matchups.length === 0 ? (
        <p className="text-sm text-ink-muted">{t('champion.noBuildData')}</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-xs text-ink-muted uppercase">
            <tr>
              <th scope="col" className="py-1 text-left font-medium">
                {t('champion.opponent')}
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                {t('stats.winRate')}
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                {t('stats.games')}
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                <span className="sr-only">{t('stats.confidence')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {matchups.map((m) => (
              <tr key={m.opponent.id} className="border-t border-line">
                <td className="py-1">
                  <ChampionLink champion={m.opponent} size={28} query={query} />
                </td>
                <td className="py-1">
                  <div className="flex justify-end">
                    <WinRate stats={m.stats} compact />
                  </div>
                </td>
                <td className="tabular py-1 text-right text-ink-muted">
                  {integer(m.stats.games, locale)}
                </td>
                <td className="py-1 text-right">
                  <ConfidenceBadge seal={m.stats.seal} games={m.stats.games} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
