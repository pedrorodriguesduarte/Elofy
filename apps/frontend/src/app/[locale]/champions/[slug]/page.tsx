import { championQuerySchema, type ChampionResponse } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { AssetIcon } from '@/components/champion/asset-icon';
import { BuildOptionList, SkillKey } from '@/components/champion/build-option-list';
import { ByTierChart } from '@/components/champion/by-tier-chart';
import { MatchupTable } from '@/components/champion/matchup-table';
import { splitMatchups } from '@/lib/matchups';
import { FilterBar } from '@/components/filters/filter-bar';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { GradeBadge } from '@/components/stats/grade-badge';
import { UpdatedAt } from '@/components/stats/updated-at';
import { WinRate } from '@/components/stats/win-rate';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { explainOption } from '@/lib/explain';
import { integer, percent } from '@/lib/format';
import { parseFilters, type SearchParams } from '@/lib/search-params';

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: SearchParams };

const MATCHUP_MIN_GAMES = 10;

async function load(slug: string, locale: string, searchParams: Awaited<SearchParams>) {
  if (!/^[A-Za-z0-9]{1,40}$/.test(slug)) notFound();
  const filters = parseFilters(championQuerySchema, searchParams);
  const result = await attempt(
    api.getChampion(slug, { ...filters, locale: locale as typeof filters.locale }),
  );
  if (!result.ok && result.status === 404) notFound();
  return { filters, result };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const { result } = await load(slug, locale, await searchParams);
  if (!result.ok) return { title: 'Elofy' };
  const { champion, role, partition } = result.data;
  const t = await getTranslations({ locale });
  const roleLabel = role ? t(`roles.${role}`) : '';
  return {
    title: `${champion.name} ${roleLabel} · builds, runas e matchups · Elofy`,
    description: partition
      ? `${champion.name} ${roleLabel}: ${t(`tiers.${partition.tier}` as 'tiers.GOLD')}, patch ${partition.patch}, ${partition.platform}.`
      : champion.name,
    openGraph: champion.image ? { images: [champion.image] } : null,
  };
}

export default async function ChampionPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [{ filters, result }, meta] = await Promise.all([
    load(slug, locale, await searchParams),
    attempt(api.getMetaFilters()),
  ]);
  if (!result.ok) return <ApiDown />;
  const data: ChampionResponse = result.data;
  const { champion, summary, builds, partition, role } = data;
  const query: Record<string, string> = partition
    ? { tier: partition.tier, patch: partition.patch, queue: partition.queue }
    : {};
  const { best, worst } = splitMatchups(data.matchups, MATCHUP_MIN_GAMES);
  const explain =
    (kind: Parameters<typeof explainOption>[1]) => (o: Parameters<typeof explainOption>[2]) =>
      explainOption(t, kind, o, summary?.stats ?? null, locale);

  return (
    <PageShell>
      {/* Cabeçalho */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-6 tablet:grid-cols-[auto_1fr] mobile:gap-4">
        <AssetIcon
          asset={champion}
          size={96}
          className="border border-gold/40 mobile:h-16 mobile:w-16"
        />
        <div>
          <h1 className="text-4xl font-semibold text-ink mobile:text-2xl">{champion.name}</h1>
          {champion.title && <p className="text-ink-muted capitalize">{champion.title}</p>}
          <nav aria-label={t('champion.roles')} className="mt-3 flex flex-wrap gap-2">
            {data.roles.map((r) => (
              <Link
                key={r.role}
                href={{
                  pathname: `/champions/${champion.slug}`,
                  query: { ...query, role: r.role },
                }}
                aria-current={r.role === role ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center gap-2 border px-3 text-sm ${r.role === role ? 'border-gold text-gold' : 'border-line text-ink-muted hover:text-ink'}`}
              >
                {t(`roles.${r.role}`)}{' '}
                <span className="tabular text-xs">{percent(r.pickRate, locale)}</span>
              </Link>
            ))}
          </nav>
        </div>
        {summary && (
          <dl className="grid grid-cols-5 gap-6 tablet:col-span-2 tablet:grid-cols-5 mobile:grid-cols-3 mobile:gap-3">
            <div className="grid justify-items-start gap-1">
              <dt className="text-xs text-ink-muted">{t('stats.grade')}</dt>
              <dd>
                <GradeBadge grade={summary.grade} size="lg" />
              </dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-xs text-ink-muted">{t('stats.winRate')}</dt>
              <dd className="text-xl">
                <WinRate stats={summary.stats} />
              </dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-xs text-ink-muted">{t('stats.pickRate')}</dt>
              <dd className="tabular text-xl font-semibold">{percent(summary.pickRate, locale)}</dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-xs text-ink-muted">{t('stats.banRate')}</dt>
              <dd className="tabular text-xl font-semibold">{percent(summary.banRate, locale)}</dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-xs text-ink-muted">{t('stats.sample')}</dt>
              <dd className="grid gap-1">
                <span className="tabular text-xl font-semibold">
                  {integer(summary.stats.games, locale)}
                </span>
                <ConfidenceBadge seal={summary.stats.seal} games={summary.stats.games} />
              </dd>
            </div>
          </dl>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <FilterBar
          partitions={meta.ok ? meta.data.partitions : []}
          values={{
            role: filters.role ?? role ?? undefined,
            tier: filters.tier,
            patch: filters.patch,
            queue: filters.queue,
          }}
          allowAllRoles={false}
        />
        <div className="flex items-center gap-4">
          {partition && <UpdatedAt partition={partition} />}
          {role && (
            <Link
              href={{ pathname: `/champions/${champion.slug}/sheet`, query: { ...query, role } }}
              className="no-print inline-flex min-h-11 items-center border border-arc/50 px-4 text-sm text-ink hover:border-gold hover:text-gold"
            >
              {t('sheet.open')}
            </Link>
          )}
        </div>
      </div>

      {!summary ? (
        <EmptyState title={t('champion.noData')}>{t('tierList.emptyHint')}</EmptyState>
      ) : (
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6 tablet:grid-cols-1">
          <div className="grid content-start gap-6">
            <Card title={t('champion.keystone')}>
              <BuildOptionList options={builds.keystone} explain={explain('keystone')} />
            </Card>
            <Card title={t('champion.runePages')}>
              <BuildOptionList options={builds.runePage} />
            </Card>
            <Card title={t('champion.coreBuild')}>
              <BuildOptionList
                options={builds.coreBuild}
                separator="›"
                emptyHint={t('champion.timelineHint')}
                explain={explain('core_build')}
              />
            </Card>
            <Card title={t('champion.items')}>
              <BuildOptionList options={builds.items} explain={explain('item')} />
            </Card>
          </div>
          <div className="grid content-start gap-6">
            <Card title={t('champion.spells')}>
              <BuildOptionList options={builds.spells} explain={explain('spells')} />
            </Card>
            <Card title={t('champion.startItems')}>
              <BuildOptionList options={builds.startItems} emptyHint={t('champion.timelineHint')} />
            </Card>
            <Card title={t('champion.skills')}>
              <div className="grid gap-4">
                <div>
                  <h3 className="mb-2 text-xs text-ink-muted">{t('champion.skillMax')}</h3>
                  <BuildOptionList
                    options={builds.skillMax.slice(0, 3)}
                    renderKey={(k) => <SkillKey value={k} />}
                    emptyHint={t('champion.timelineHint')}
                  />
                </div>
                <div>
                  <h3 className="mb-2 text-xs text-ink-muted">{t('champion.skillStart')}</h3>
                  <BuildOptionList
                    options={builds.skillStart.slice(0, 3)}
                    renderKey={(k) => <SkillKey value={k} />}
                    emptyHint={t('champion.timelineHint')}
                  />
                </div>
              </div>
            </Card>
            <Card
              title={t('champion.matchups')}
              action={
                <span className="text-xs text-ink-faint">
                  {t('champion.minGames', { count: MATCHUP_MIN_GAMES })}
                </span>
              }
            >
              <div className="grid gap-6">
                <MatchupTable
                  title={t('champion.best')}
                  matchups={best}
                  query={{ ...query, role: role ?? '' }}
                />
                <MatchupTable
                  title={t('champion.worst')}
                  matchups={worst}
                  query={{ ...query, role: role ?? '' }}
                />
              </div>
            </Card>
            <Card title={t('champion.byTier')}>
              <ByTierChart rows={data.byTier} />
            </Card>
          </div>
        </div>
      )}
    </PageShell>
  );
}
