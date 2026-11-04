import { useLocale, useTranslations } from 'next-intl';
import type { Stat } from '@elofy/shared';
import { cn } from '@/lib/cn';
import { percent } from '@/lib/format';

/** Taxa de vitória com intervalo de 95% desenhado (barra de 40% a 60%). */
export function WinRate({ stats, compact = false }: { stats: Stat; compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslations('stats');
  const lo = Math.max(0.4, Math.min(0.6, stats.winRateLow));
  const hi = Math.max(0.4, Math.min(0.6, stats.winRateHigh));
  const mid = Math.max(0.4, Math.min(0.6, stats.winRate));
  const pos = (v: number) => `${((v - 0.4) / 0.2) * 100}%`;
  const label = t('interval', {
    low: percent(stats.winRateLow, locale),
    high: percent(stats.winRateHigh, locale),
  });
  const tone =
    stats.winRate >= 0.52 ? 'text-win' : stats.winRate <= 0.48 ? 'text-loss' : 'text-ink';

  return (
    <div className="grid gap-1" title={label}>
      <span className={cn('tabular font-semibold', tone)}>{percent(stats.winRate, locale)}</span>
      {!compact && (
        <span aria-hidden className="relative block h-1 w-20 bg-white/10">
          <span
            className="absolute top-0 h-1 bg-arc/50"
            style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }}
          />
          <span className="absolute -top-0.5 h-2 w-0.5 bg-ink" style={{ left: pos(mid) }} />
          <span className="absolute -top-0.5 left-1/2 h-2 w-px bg-white/30" />
        </span>
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}
