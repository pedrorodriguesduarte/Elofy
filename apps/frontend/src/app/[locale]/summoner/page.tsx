import { RIOT_PLATFORMS, riotIdSchema } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { GapTable } from '@/components/summoner/gap-table';
import { MatchList } from '@/components/summoner/match-list';
import { SummonerSearch } from '@/components/summoner/summoner-search';
import { WeeklyPlanCard } from '@/components/summoner/weekly-plan';
import { AssetIcon } from '@/components/champion/asset-icon';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';
import { dateTime, decimal, percent } from '@/lib/format';
import type { SearchParams } from '@/lib/search-params';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'summoner' });
  const riotId = (await searchParams).riotId;
  // Página de pessoa: não indexar (minimização de dados / LGPD).
  return {
    title: `${typeof riotId === 'string' ? riotId : t('title')} · Elofy`,
    robots: { index: false },
  };
}

export default async function SummonerPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await searchParams;
  const riotIdRaw = typeof sp.riotId === 'string' ? sp.riotId : '';
  const platform =
    typeof sp.platform === 'string' && (RIOT_PLATFORMS as readonly string[]).includes(sp.platform)
      ? sp.platform
      : 'BR1';

  const header = (
    <>
      <PageHeader title={t('summoner.title')} subtitle={t('summoner.subtitle')} />
      <SummonerSearch defaultRiotId={riotIdRaw} defaultPlatform={platform} />
    </>
  );

  if (!riotIdRaw) return <PageShell>{header}</PageShell>;
  if (!riotIdSchema.safeParse(riotIdRaw).success) {
    return (
      <PageShell>
        {header}
        <EmptyState title={t('summoner.invalid')} />
      </PageShell>
    );
  }

  const result = await attempt(
    api.getSummoner({ riotId: riotIdRaw, platform, locale }, { cache: 'no-store' }),
  );
  if (!result.ok) {
    const message =
      result.status === 404
        ? t('summoner.notFound')
        : result.status === 429
          ? t('summoner.rateLimited')
          : result.status === 503
            ? t('summoner.unavailable')
            : t('common.apiDown');
    return (
      <PageShell>
        {header}
        <EmptyState title={message} />
      </PageShell>
    );
  }

  const s = result.data;
  const riotId = `${s.account.gameName}#${s.account.tagLine}`;
  return (
    <PageShell>
      {header}

      <section className="flex flex-wrap items-center gap-6 border border-line bg-surface-raised/70 p-5">
        {s.profile.icon && (
          <AssetIcon
            asset={{ name: riotId, image: s.profile.icon }}
            size={80}
            className="border border-gold/40"
          />
        )}
        <div className="grid gap-1">
          <h2 className="text-2xl font-semibold">
            {s.account.gameName}
            <span className="text-ink-muted">#{s.account.tagLine}</span>
          </h2>
          <p className="text-sm text-ink-muted">
            {t('summoner.level', { level: s.profile.level })} · {s.account.platform}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-3 tablet:ml-0">
          {s.ranks.length === 0 && (
            <span className="text-sm text-ink-muted">{t('summoner.unranked')}</span>
          )}
          {s.ranks.map((r) => (
            <div key={r.queue} className="grid min-w-44 gap-0.5 border border-line px-4 py-2">
              <span className="text-xs text-ink-muted">
                {t(
                  `filters.queues.${r.queue === 'RANKED_FLEX_SR' ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5'}`,
                )}
              </span>
              <span className="font-semibold text-gold">
                {t(`tiers.${r.tier}` as 'tiers.GOLD')} {r.division ?? ''}
              </span>
              <span className="tabular text-xs text-ink-muted">
                {t('summoner.lp', { lp: r.leaguePoints })} ·{' '}
                {t('summoner.record', { wins: r.wins, losses: r.losses })} ·{' '}
                {percent(r.winRate, locale, 0)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-6 tablet:grid-cols-1">
        <div className="grid content-start gap-6">
          {s.averages && (
            <Card title={t('summoner.averages')}>
              <dl className="grid grid-cols-6 gap-4 mobile:grid-cols-3">
                {[
                  [t('stats.winRate'), percent(s.averages.wins / s.averages.games, locale, 0)],
                  [t('summoner.kda'), decimal(s.averages.kda, locale, 2)],
                  [t('summoner.csMin'), decimal(s.averages.csPerMin, locale)],
                  [t('summoner.vision'), decimal(s.averages.visionPerMin, locale, 2)],
                  [t('summoner.kp'), percent(s.averages.killParticipation, locale, 0)],
                  [t('summoner.damage'), decimal(s.averages.damagePerMin, locale, 0)],
                ].map(([label, value]) => (
                  <div key={label} className="grid gap-1">
                    <dt className="text-xs text-ink-muted">{label}</dt>
                    <dd className="tabular text-lg font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
          <Card title={t('summoner.history')}>
            <MatchList matches={s.matches} />
          </Card>
        </div>
        <aside className="grid content-start gap-6">
          <Card title={t('summoner.gap.title')}>
            <p className="mb-3 text-xs text-ink-muted">{t('summoner.gap.subtitle')}</p>
            {s.gap ? (
              <GapTable gap={s.gap} />
            ) : (
              <p className="text-sm text-ink-muted">{t('summoner.gap.noRank')}</p>
            )}
          </Card>
          {s.gap && (
            <Card title={t('summoner.plan.title')}>
              <p className="mb-3 text-xs text-ink-muted">{t('summoner.plan.subtitle')}</p>
              <WeeklyPlanCard riotId={riotId} gap={s.gap} matches={s.matches} />
            </Card>
          )}
          <p className="text-xs text-ink-faint">
            {t('summoner.fetchedAt', { date: dateTime(s.fetchedAt, locale) })} {t('summoner.noMmr')}
          </p>
        </aside>
      </div>
    </PageShell>
  );
}
