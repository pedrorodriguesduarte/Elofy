'use client';

import { ALL_TIERS } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { percent } from '@/lib/format';

type Row = { tier: string; winRate: number; low: number; high: number; games: number };

export function ByTierChart({
  rows,
}: {
  rows: {
    tier: string;
    stats: { winRate: number; winRateLow: number; winRateHigh: number; games: number };
  }[];
}) {
  const t = useTranslations();
  const locale = useLocale();
  const data: (Row & { error: [number, number]; label: string })[] = [...rows]
    .sort((a, b) => ALL_TIERS.indexOf(a.tier as never) - ALL_TIERS.indexOf(b.tier as never))
    .map((r) => ({
      tier: r.tier,
      label: t(`tiers.${r.tier}` as 'tiers.GOLD'),
      winRate: r.stats.winRate,
      low: r.stats.winRateLow,
      high: r.stats.winRateHigh,
      games: r.stats.games,
      error: [r.stats.winRate - r.stats.winRateLow, r.stats.winRateHigh - r.stats.winRate],
    }));

  if (data.length === 0)
    return <p className="text-sm text-ink-muted">{t('champion.noBuildData')}</p>;

  return (
    <figure>
      <div
        className="h-64 w-full"
        role="img"
        aria-label={data
          .map((d) => `${d.label}: ${percent(d.winRate, locale)} (n=${d.games})`)
          .join('; ')}
      >
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="rgb(255 255 255 / 8%)" vertical={false} />
            <XAxis dataKey="label" stroke="#a8a9b4" fontSize={12} tickLine={false} />
            <YAxis
              domain={[0.35, 0.65]}
              tickFormatter={(v: number) => percent(v, locale, 0)}
              stroke="#a8a9b4"
              fontSize={12}
              width={48}
            />
            <ReferenceLine y={0.5} stroke="rgb(255 255 255 / 30%)" strokeDasharray="4 4" />
            <Tooltip
              cursor={{ fill: 'rgb(255 255 255 / 4%)' }}
              contentStyle={{
                background: '#0f1124',
                border: '1px solid rgb(255 255 255 / 12%)',
                color: '#f7f7fa',
              }}
              formatter={(v) => percent(Number(v), locale)}
              labelFormatter={(label, payload) => {
                const row = payload?.[0]?.payload as Row | undefined;
                return row
                  ? `${label} · n = ${row.games} · ${percent(row.low, locale)}–${percent(row.high, locale)}`
                  : String(label);
              }}
            />
            <Bar dataKey="winRate" name={t('stats.winRate')} fill="#f0c048" maxBarSize={48}>
              <ErrorBar dataKey="error" stroke="#48aeee" width={8} strokeWidth={2} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-ink-muted">{t('champion.byTierHint')}</figcaption>
    </figure>
  );
}
