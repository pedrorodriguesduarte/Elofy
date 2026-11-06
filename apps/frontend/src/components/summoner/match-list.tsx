import type { MatchSummary } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { AssetIcon } from '@/components/champion/asset-icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { decimal, duration, integer, percent, timeAgo } from '@/lib/format';

const KNOWN_QUEUES = new Set([420, 440, 400, 430, 450, 490]);

export function MatchList({
  matches,
  platform,
  riotId,
}: {
  matches: MatchSummary[];
  platform: string;
  riotId: string;
}) {
  const t = useTranslations('summoner');
  const tr = useTranslations('roles');
  const locale = useLocale();
  if (matches.length === 0) return <p className="text-sm text-ink-muted">{t('noMatches')}</p>;

  return (
    <ol className="grid gap-2">
      {matches.map((m) => {
        const minutes = m.durationSec / 60;
        const result = m.remake ? t('remake') : m.win ? t('win') : t('loss');
        return (
          <li key={m.matchId}>
            <Link
              href={{ pathname: `/matches/${m.matchId}`, query: { platform, riotId } }}
              className={cn(
                'grid grid-cols-[120px_minmax(180px,1.2fr)_110px_120px_minmax(220px,1fr)] items-center gap-4 border-l-4 bg-surface-raised/70 px-4 py-3 hover:bg-white/[0.04]',
                'tablet:grid-cols-[110px_1fr_1fr] mobile:grid-cols-2 mobile:gap-2',
                m.remake ? 'border-ink-faint' : m.win ? 'border-win' : 'border-loss',
              )}
            >
              <div className="grid text-xs">
                <span
                  className={cn(
                    'font-semibold',
                    m.remake ? 'text-ink-muted' : m.win ? 'text-win' : 'text-loss',
                  )}
                >
                  {result}
                </span>
                <span className="text-ink-muted">
                  {t(`queue.${KNOWN_QUEUES.has(m.queueId) ? m.queueId : 'other'}` as 'queue.420')}
                </span>
                <span className="text-ink-faint">
                  {duration(m.durationSec)} · {timeAgo(m.startedAt, locale)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <AssetIcon asset={m.champion} size={44} className="shrink-0" />
                <div className="grid gap-1">
                  <span className="text-sm font-medium">{m.champion.name}</span>
                  <span className="text-xs text-ink-muted">{m.role ? tr(m.role) : '—'}</span>
                </div>
                <div className="ml-1 grid gap-0.5">
                  {m.keystone && <AssetIcon asset={m.keystone} size={20} />}
                  <span className="flex gap-0.5">
                    {m.spells.map((s, i) => (
                      <AssetIcon key={i} asset={s} size={20} />
                    ))}
                  </span>
                </div>
              </div>
              <div className="grid text-sm">
                <span className="tabular font-semibold">
                  {m.kills} / <span className="text-loss">{m.deaths}</span> / {m.assists}
                </span>
                <span className="tabular text-xs text-ink-muted">
                  {t('kda')} {decimal((m.kills + m.assists) / Math.max(1, m.deaths), locale, 2)}
                </span>
              </div>
              <div className="tabular grid text-xs text-ink-muted">
                <span>
                  {t('cs')} {m.cs} ({decimal(m.cs / minutes, locale)}/min)
                </span>
                <span>
                  {t('kp')} {percent(m.killParticipation, locale, 0)} · {t('vision')}{' '}
                  {integer(Math.round(m.visionScore), locale)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 tablet:col-span-3 mobile:col-span-2">
                {m.items.map((item, i) => (
                  <AssetIcon key={`${item.id}-${i}`} asset={item} size={28} />
                ))}
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
