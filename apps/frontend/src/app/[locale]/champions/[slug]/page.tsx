import { championQuerySchema, type ChampionResponse } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { AbilityList } from '@/components/champion/ability-list';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ChampionStage } from '@/components/champion/champion-stage';
import { BuildOptionList, SkillKey } from '@/components/champion/build-option-list';
import { ByTierChart } from '@/components/champion/by-tier-chart';
import { MatchupTable } from '@/components/champion/matchup-table';
import { ProGames } from '@/components/champion/pro-games';
import { FilterBar } from '@/components/filters/filter-bar';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { GradeBadge } from '@/components/stats/grade-badge';
import { NoSample } from '@/components/stats/no-sample';
import { UpdatedAt } from '@/components/stats/updated-at';
import { WinRate } from '@/components/stats/win-rate';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { explainOption } from '@/lib/explain';
import { integer, percent } from '@/lib/format';
import { splitMatchups } from '@/lib/matchups';
import { parseFilters, type SearchParams } from '@/lib/search-params';
import { withRegion } from '@/lib/region-server';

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
  const { result } = await load(slug, locale, await withRegion(await searchParams));
  if (!result.ok) return { title: 'Elofy' };
  const { champion, role, details } = result.data;
  const t = await getTranslations({ locale });
  const roleLabel = role ? t(`roles.${role}`) : '';
  return {
    title: `${champion.name} ${roleLabel} · builds, runas e matchups · Elofy`,
    description: `${champion.name}${champion.title ? `, ${champion.title}` : ''}: habilidades, skins, builds e matchups.`,
    openGraph: { images: [details?.splash ?? champion.image ?? '/brand/logo.jpg'] },
  };
}

function ProfileBars({
  info,
  t,
}: {
  info: NonNullable<ChampionResponse['details']>['info'];
  t: (k: string) => string;
}) {
  if (!info) return null;
  const bars: [string, number, string][] = [
    [t('attack'), info.attack, 'bg-loss'],
    [t('defense'), info.defense, 'bg-win'],
    [t('magic'), info.magic, 'bg-arc'],
  ];
  return (
    <dl className="grid gap-2">
      {bars.map(([label, value, color]) => (
        <div key={label} className="grid grid-cols-[80px_1fr_24px] items-center gap-3 text-xs">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="h-1.5 bg-white/10">
            <span className={`block h-1.5 ${color}`} style={{ width: `${value * 10}%` }} />
          </dd>
          <dd className="tabular text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function ChampionPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const raw = await withRegion(await searchParams);
  const opponentSlug =
    typeof raw.opponent === 'string' && /^[A-Za-z0-9]{1,40}$/.test(raw.opponent)
      ? raw.opponent
      : undefined;
  const [{ filters, result }, meta, roster] = await Promise.all([
    load(slug, locale, raw),
    attempt(api.getMetaFilters()),
    attempt(api.getChampions(locale)),
  ]);
  if (!result.ok) return <ApiDown />;
  const data: ChampionResponse = result.data;
  const { champion, summary, builds, partition, role, details } = data;
  const pro = await attempt(
    api.getProGames(champion.slug, {
      role: role ?? filters.role ?? undefined,
      locale,
    }),
  );
  const query: Record<string, string> = {
    platform: partition?.platform ?? filters.platform ?? 'BR1',
    queue: partition?.queue ?? filters.queue,
    ...(partition ? { tier: partition.tier, patch: partition.patch } : {}),
  };
  const { best, worst } = splitMatchups(data.matchups, MATCHUP_MIN_GAMES);
  const explain =
    (kind: Parameters<typeof explainOption>[1]) => (o: Parameters<typeof explainOption>[2]) =>
      explainOption(t, kind, o, summary?.stats ?? null, locale);
  const ta = (k: string) => t(`abilities.${k}`);

  return (
    <div className="grid gap-8 pb-10">
      <ChampionStage
        championName={champion.name}
        portrait={champion}
        skins={details?.skins ?? []}
        fallbackSplash={details?.splash ?? null}
      >
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            {champion.tags.map((tag) => (
              <span
                key={tag}
                className="border border-gold/40 bg-background/60 px-2 py-0.5 text-[11px] tracking-wider text-gold uppercase"
              >
                {/* Tags do Data Dragon vêm em inglês em todo locale (issue #77). */}
                {t.has(`championTags.${tag}`)
                  ? t(`championTags.${tag}` as 'championTags.Mage')
                  : tag}
              </span>
            ))}
          </div>
          <h1 className="text-5xl font-bold text-ink mobile:text-3xl">{champion.name}</h1>
          {champion.title && (
            <p className="text-lg text-ink-muted first-letter:uppercase">{champion.title}</p>
          )}
          {data.roles.length > 0 && (
            <nav aria-label={t('champion.roles')} className="flex flex-wrap gap-2">
              {data.roles.map((r) => (
                <Link
                  key={r.role}
                  href={{
                    pathname: `/champions/${champion.slug}`,
                    query: { ...query, role: r.role },
                  }}
                  aria-current={r.role === role ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 border bg-background/60 px-3 text-sm ${r.role === role ? 'border-gold text-gold' : 'border-line text-ink-muted hover:text-ink'}`}
                >
                  <RoleIcon role={r.role} size={18} />
                  {t(`roles.${r.role}`)}{' '}
                  <span className="tabular text-xs">{percent(r.pickRate, locale)}</span>
                </Link>
              ))}
            </nav>
          )}
        </div>
        {summary && (
          <div className="grid gap-3 border border-line bg-background/70 p-4">
            <dl className="grid grid-cols-3 gap-x-6 gap-y-4 mobile:grid-cols-2 mobile:gap-x-3">
              <div className="grid justify-items-start gap-1">
                <dt className="text-xs text-ink-muted">{t('stats.grade')}</dt>
                <dd>
                  <GradeBadge grade={summary.grade} size="lg" />
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('stats.winRate')}</dt>
                <dd className="text-2xl">
                  <WinRate stats={summary.stats} />
                </dd>
              </div>
              <div className="grid gap-1 mobile:col-span-2">
                <dt className="text-xs text-ink-muted">{t('stats.sample')}</dt>
                <dd className="flex flex-wrap items-center gap-2">
                  <span className="tabular text-xl font-semibold">
                    {integer(summary.stats.games, locale)}
                  </span>
                  <ConfidenceBadge seal={summary.stats.seal} games={summary.stats.games} />
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('stats.pickRate')}</dt>
                <dd className="tabular text-base font-semibold">
                  {percent(summary.pickRate, locale)}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('stats.banRate')}</dt>
                <dd className="tabular text-base font-semibold">
                  {percent(summary.banRate, locale)}
                </dd>
              </div>
            </dl>
            {partition && <UpdatedAt partition={partition} />}
          </div>
        )}
      </ChampionStage>

      <div className="mx-auto grid w-full max-w-[1440px] gap-6 px-8 tablet:px-5 mobile:px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <FilterBar
              partitions={meta.ok ? meta.data.partitions : []}
              realPatches={meta.ok ? meta.data.patches : []}
              values={{
                platform: filters.platform,
                role: filters.role ?? role ?? undefined,
                tier: filters.tier,
                patch: filters.patch,
                queue: filters.queue,
                opponent: opponentSlug,
              }}
              opponents={
                roster.ok
                  ? roster.data.champions.map((item) => ({
                      slug: item.slug,
                      name: item.name,
                      image: item.image,
                    }))
                  : []
              }
              fields={['platform', 'tier', 'patch', 'queue']}
            />
          </div>
          <div className="flex items-center gap-4">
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

        {opponentSlug &&
          (() => {
            const matchup = data.matchups.find(
              (item) => item.opponent.slug.toLowerCase() === opponentSlug.toLowerCase(),
            );
            const named =
              matchup?.opponent ??
              (roster.ok
                ? roster.data.champions.find(
                    (item) => item.slug.toLowerCase() === opponentSlug.toLowerCase(),
                  )
                : undefined);
            if (!named) return null;
            return (
              <div className="flex flex-wrap items-center gap-3 border border-arc/40 bg-arc/5 p-3">
                <span className="text-xs text-ink-muted uppercase">{t('sheet.vs')}</span>
                <AssetIcon asset={named} size={36} />
                <span className="font-medium">{named.name}</span>
                {matchup ? (
                  <span className="ml-auto flex items-center gap-3">
                    <WinRate stats={matchup.stats} compact />
                    <ConfidenceBadge seal={matchup.stats.seal} games={matchup.stats.games} />
                  </span>
                ) : (
                  <span className="text-sm text-ink-muted">{t('sheet.noSample')}</span>
                )}
              </div>
            );
          })()}

        {summary ? (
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
                <BuildOptionList
                  options={builds.startItems}
                  emptyHint={t('champion.timelineHint')}
                />
              </Card>
              <Card title={t('champion.skills')}>
                <div className="grid gap-4">
                  <BuildOptionList
                    options={builds.skillMax.slice(0, 3)}
                    renderKey={(k) => <SkillKey value={k} />}
                    emptyHint={t('champion.timelineHint')}
                  />
                  <BuildOptionList
                    options={builds.skillStart.slice(0, 3)}
                    renderKey={(k) => <SkillKey value={k} />}
                  />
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
        ) : (
          <div className="grid gap-3">
            <NoSample
              partitions={meta.ok ? meta.data.partitions : []}
              filters={{
                platform: filters.platform,
                queue: filters.queue,
                tier: filters.tier,
                patch: filters.patch,
              }}
            />
            <p className="text-sm text-ink-muted">{ta('noStats')}</p>
          </div>
        )}

        {pro.ok ? (
          <ProGames data={pro.data} locale={locale} />
        ) : (
          <p className="border border-dashed border-line p-5 text-sm text-ink-muted">
            {t('pro.unavailable')}
          </p>
        )}

        {details && (
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-6 tablet:grid-cols-1">
            <div className="grid content-start gap-6">
              <Card title={ta('title')}>
                <AbilityList abilities={details.abilities} />
              </Card>
              <Card title={ta('profile')}>
                <ProfileBars info={details.info} t={ta} />
              </Card>
            </div>
            <div className="grid content-start gap-6">
              {(details.allyTips.length > 0 || details.enemyTips.length > 0) && (
                <div className="grid grid-cols-2 gap-6 mobile:grid-cols-1">
                  <Card title={ta('allyTips')}>
                    <ul className="grid list-disc gap-2 pl-4 text-sm text-ink-muted">
                      {details.allyTips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </Card>
                  <Card title={ta('enemyTips')}>
                    <ul className="grid list-disc gap-2 pl-4 text-sm text-ink-muted">
                      {details.enemyTips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </Card>
                </div>
              )}
              {details.lore && (
                <Card title={ta('lore')}>
                  <p className="text-sm leading-relaxed text-ink-muted">{details.lore}</p>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
