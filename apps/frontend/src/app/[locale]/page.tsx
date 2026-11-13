import { ArrowRight } from 'lucide-react';
import {
  ALL_TIERS,
  ALL_TIERS_PARTITION,
  DDRAGON_BASE_URL,
  type EsportsMatchDto,
} from '@elofy/shared';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { FilterBar } from '@/components/filters/filter-bar';
import { DataStatus } from '@/components/home/data-status';
import { OverviewList } from '@/components/home/overview-list';
import { NoSample } from '@/components/stats/no-sample';
import { SummonerSearch } from '@/components/summoner/summoner-search';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { cn } from '@/lib/cn';
import { integer, percent, timeAgo } from '@/lib/format';
import { homeFilterHref } from '@/lib/home-links';
import type { SearchParams } from '@/lib/search-params';
import { withRegion } from '@/lib/region-server';
import { RiotImage } from '@/components/ui/riot-image';
import { buttonClass } from '@/components/ui/button';
import { Reveal } from '@/components/ui/reveal';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

/** Campeão do dia (determinístico): troca a splash art da home diariamente. */
function dailyIndex(length: number): number {
  const day = Math.floor(Date.now() / 86_400_000);
  return length ? (day * 2654435761) % length : 0;
}

export default async function HomePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await withRegion(await searchParams);
  const tierParam =
    typeof sp.tier === 'string' && (ALL_TIERS as readonly string[]).includes(sp.tier)
      ? sp.tier
      : undefined;

  const now = new Date();
  const [overview, champs, status, meta, esports] = await Promise.all([
    attempt(
      api.getOverview({
        locale: locale as 'pt-BR',
        platform: sp.platform as 'BR1',
        ...(tierParam ? { tier: tierParam as 'GOLD' } : {}),
      }),
    ),
    attempt(api.getChampions(locale)),
    attempt(api.getStatus()),
    attempt(api.getMetaFilters()),
    attempt(
      api.getEsportsMatches({
        from: now.toISOString(),
        to: new Date(now.getTime() + 10 * 86_400_000).toISOString(),
      }),
    ),
  ]);

  const o = overview.ok ? overview.data : null;
  const partition = o?.partition ?? null;
  const champions = champs.ok ? champs.data.champions : [];
  const featured = o?.strongest[0]?.champion ?? champions[dailyIndex(champions.length)];
  const splash = featured
    ? `${DDRAGON_BASE_URL}/cdn/img/champion/splash/${featured.slug}_0.jpg`
    : null;
  const currentPatch =
    (meta.ok ? meta.data.currentPatch : null) ?? (status.ok ? status.data.currentPatch : null);
  const tiersWithData = meta.ok
    ? [ALL_TIERS_PARTITION, ...ALL_TIERS].filter((tier) =>
        meta.data.partitions.some(
          (p) =>
            p.tier === tier &&
            p.queue === 'RANKED_SOLO_5x5' &&
            p.platform === sp.platform &&
            p.totalMatches > 0,
        ),
      )
    : [];
  const showStatus = status.ok && (!status.data.riotKeyConfigured || status.data.matches === 0);
  const upcoming: EsportsMatchDto[] = esports.ok ? esports.data.matches.slice(0, 6) : [];
  const strip = champions.length
    ? Array.from(
        { length: Math.min(24, champions.length) },
        (_, i) => champions[(dailyIndex(champions.length) + i * 7) % champions.length]!,
      )
    : [];
  const hasData = Boolean(o && o.strongest.length + o.mostPicked.length > 0);

  return (
    <div className="grid gap-10 pb-14">
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-line">
        {splash && (
          <RiotImage
            src={splash}
            alt=""
            fill
            priority
            unoptimized
            sizes="100vw"
            className="-z-10 object-cover object-[60%_20%] opacity-45"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/85 to-background/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-transparent to-background/40" />
        <div className="mx-auto grid w-full max-w-[1440px] gap-5 px-8 pt-16 pb-12 tablet:px-5 mobile:px-4 mobile:pt-10 mobile:pb-8">
          <div className="flex flex-wrap items-center gap-2">
            {currentPatch && (
              <span className="border border-gold/70 bg-gold/15 px-3 py-1 text-xs font-bold tracking-wider text-gold uppercase">
                {t('dash.patch', { patch: currentPatch })}
              </span>
            )}
            {partition && (
              <span className="border border-line bg-background/60 px-3 py-1 text-xs text-ink-muted">
                {t('dash.matches', { count: integer(partition.totalMatches, locale) })}
                {partition.updatedAt &&
                  ` · ${t('dash.updated', { ago: timeAgo(partition.updatedAt, locale) })}`}
              </span>
            )}
            <span className="border border-line bg-background/60 px-3 py-1 text-xs text-ink-muted">
              {t('home.eyebrow', {
                region: t(`filters.platforms.${sp.platform}` as 'filters.platforms.BR1'),
              })}
            </span>
          </div>
          <h1 className="max-w-3xl text-6xl leading-[1.05] font-bold tablet:text-5xl mobile:text-3xl">
            {t('home.headline')}
          </h1>
          <p className="max-w-2xl text-lg text-ink-muted mobile:text-base">{t('home.subhead')}</p>
          <SummonerSearch large defaultPlatform={sp.platform} />
          <div className="flex flex-wrap gap-3">
            <Link href="/tier-list" className={buttonClass({ variant: 'primary' })}>
              {t('home.ctaPrimary')}
            </Link>
            <Link href="/draft" className={buttonClass({ variant: 'outline' })}>
              {t('nav.draft')}
            </Link>
            <Link href="/calendar" className={buttonClass({ variant: 'outline' })}>
              {t('nav.calendar')}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-8 tablet:px-5 mobile:px-4">
        {/* Região: o mesmo controle das outras telas; a URL manda sobre o cookie (#48). */}
        <FilterBar
          partitions={meta.ok ? meta.data.partitions : []}
          values={{ platform: sp.platform, tier: partition?.tier ?? tierParam }}
          fields={['platform']}
        />

        {/* Elo do painel */}
        {tiersWithData.length > 0 && (
          <nav aria-label={t('dash.tierFilter')} className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-ink-muted uppercase">{t('dash.tierFilter')}</span>
            {tiersWithData.map((tier) => {
              const active = (partition?.tier ?? tierParam) === tier;
              return (
                <Link
                  key={tier}
                  href={homeFilterHref({ platform: sp.platform }, { tier })}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-9 items-center border px-3 text-xs',
                    active
                      ? 'border-gold bg-gold/10 text-gold'
                      : 'border-line text-ink-muted hover:text-ink',
                  )}
                >
                  {t(`tiers.${tier}` as 'tiers.GOLD')}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Coleta parada (issue #47): os números continuam, mas com a idade deles à vista. */}
        {status.ok && status.data.ingestStale && status.data.lastMatchAt && (
          <p role="status" className="border-l-2 border-loss bg-loss/10 px-4 py-3 text-sm text-ink">
            {t('dash.stale', { ago: timeAgo(status.data.lastMatchAt, locale) })}
          </p>
        )}

        {showStatus && status.ok && (
          <div
            className={cn('grid gap-6', hasData ? '' : 'grid-cols-[1fr_1fr] tablet:grid-cols-1')}
          >
            <DataStatus status={status.data} />
            {!hasData && (
              <section className="grid content-start gap-3 border border-dashed border-line p-5 text-sm text-ink-muted">
                <h2 className="text-sm font-semibold tracking-[0.12em] text-ink uppercase">
                  {t('home.topTitle')}
                </h2>
                <p>{t('home.topEmpty')}</p>
              </section>
            )}
          </div>
        )}

        {/* Região sem partidas: diz qual recorte falta, sem mostrar números de outra região. */}
        {!hasData && meta.ok && (
          <NoSample
            partitions={meta.data.partitions}
            filters={{ platform: sp.platform, ...(tierParam ? { tier: tierParam } : {}) }}
          />
        )}

        {hasData && o && (
          <>
            <Reveal className="grid grid-cols-3 gap-4 tablet:grid-cols-1">
              <OverviewList
                title={t('dash.strongest')}
                hint={t('dash.strongestHint')}
                rows={o.strongest.slice(0, 8)}
                metric="winRate"
                accent="win"
              />
              <OverviewList
                title={t('dash.mostBanned')}
                rows={o.mostBanned.slice(0, 8)}
                metric="banRate"
                sampleMatches={partition?.totalMatches}
                accent="loss"
              />
              <OverviewList
                title={t('dash.mostPicked')}
                rows={o.mostPicked.slice(0, 8)}
                metric="pickRate"
                sampleMatches={partition?.totalMatches}
                accent="arc"
              />
            </Reveal>

            <section className="grid gap-3">
              <div className="flex items-end justify-between">
                <h2 className="text-lg font-semibold">{t('dash.byRole')}</h2>
                <Link href="/tier-list" className="text-sm text-arc hover:text-gold">
                  {t('dash.seeAll')} <ArrowRight aria-hidden size={14} className="inline" />
                </Link>
              </div>
              <div className="grid grid-cols-5 gap-3 tablet:grid-cols-2 mobile:grid-cols-1">
                {o.byRole.map((g) => (
                  <section
                    key={g.role}
                    className="grid content-start gap-2 border border-line bg-surface-raised/70 p-3"
                  >
                    <h3 className="flex items-center gap-2 border-b border-line pb-2 text-sm font-semibold">
                      <RoleIcon role={g.role} size={18} className="text-gold" />{' '}
                      {t(`roles.${g.role}`)}
                    </h3>
                    {g.rows.map((r) => (
                      <Link
                        key={r.champion.id}
                        href={{
                          pathname: `/champions/${r.champion.slug}`,
                          query: { role: g.role },
                        }}
                        className="flex items-center gap-2 text-sm hover:text-gold"
                      >
                        <AssetIcon asset={r.champion} size={30} />
                        <span className="flex-1 truncate">{r.champion.name}</span>
                        <span className="tabular text-xs text-win">
                          {percent(r.stats.winRate, locale)}
                        </span>
                      </Link>
                    ))}
                    {g.rows.length === 0 && <span className="text-xs text-ink-faint">—</span>}
                  </section>
                ))}
              </div>
            </section>
          </>
        )}

        <div
          className={cn('grid gap-4', hasData ? 'grid-cols-3 tablet:grid-cols-1' : 'grid-cols-1')}
        >
          {hasData && o && (
            <>
              <OverviewList
                title={t('dash.risers')}
                hint={o.previousPatch ? t('dash.vsPatch', { patch: o.previousPatch }) : undefined}
                rows={o.risers}
                metric="delta"
                accent="win"
                empty={t('dash.noPrevious')}
              />
              <OverviewList
                title={t('dash.fallers')}
                hint={o.previousPatch ? t('dash.vsPatch', { patch: o.previousPatch }) : undefined}
                rows={o.fallers}
                metric="delta"
                accent="loss"
                empty={t('dash.noPrevious')}
              />
            </>
          )}
          {upcoming.length > 0 && (
            <section className="grid content-start gap-3 border border-line bg-surface-raised/70 p-4">
              <header className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-[0.12em] uppercase">
                  {t('dash.upcoming')}
                </h2>
                <Link href="/calendar" className="text-xs text-arc hover:text-gold">
                  {t('dash.seeCalendar')} <ArrowRight aria-hidden size={14} className="inline" />
                </Link>
              </header>
              <ul className="grid gap-2">
                {upcoming.map((m) => (
                  <li
                    key={m.id}
                    className="grid grid-cols-[52px_1fr_auto] items-center gap-3 text-sm"
                  >
                    <span className="text-[11px] font-bold tracking-wider text-gold">
                      {m.league}
                    </span>
                    <span className="truncate">
                      {m.team1} <span className="text-ink-faint">×</span> {m.team2}
                    </span>
                    <time dateTime={m.startsAt} className="tabular text-xs text-ink-muted">
                      {new Intl.DateTimeFormat(locale, {
                        weekday: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'America/Sao_Paulo',
                      }).format(new Date(m.startsAt))}
                    </time>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {strip.length > 0 && (
          <section className="grid gap-3">
            <div className="flex items-end justify-between">
              <h2 className="text-lg font-semibold">{t('nav.champions')}</h2>
              <Link href="/champions" className="text-sm text-arc hover:text-gold">
                {t('home2.explore')} <ArrowRight aria-hidden size={14} className="inline" />
              </Link>
            </div>
            <ul className="grid grid-cols-12 gap-2 tablet:grid-cols-8 mobile:grid-cols-4">
              {strip.map((c) => (
                <li key={c.id}>
                  <Link href={`/champions/${c.slug}`} title={c.name} className="group block">
                    <AssetIcon
                      asset={c}
                      size={96}
                      className="h-auto w-full border border-line transition group-hover:scale-105 group-hover:border-gold"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
