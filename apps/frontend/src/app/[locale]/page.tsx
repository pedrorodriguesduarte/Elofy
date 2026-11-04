import { DDRAGON_BASE_URL, ROLES, type TierListRow } from '@elofy/shared';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ChampionLink } from '@/components/champion/champion-avatar';
import { GradeBadge } from '@/components/stats/grade-badge';
import { UpdatedAt } from '@/components/stats/updated-at';
import { SummonerSearch } from '@/components/summoner/summoner-search';
import { Card } from '@/components/ui/card';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { percent } from '@/lib/format';
import { sortRows } from '@/lib/tier-sort';

type Props = { params: Promise<{ locale: string }> };

function topByRole(rows: TierListRow[], perRole = 3) {
  return ROLES.map((role) => ({
    role,
    rows: sortRows(
      rows.filter((r) => r.role === role && r.grade !== '?'),
      'grade',
      true,
    ).slice(0, perRole),
  }));
}

/** Campeão do dia (determinístico): troca a splash art da home diariamente. */
function dailyIndex(length: number): number {
  const day = Math.floor(Date.now() / 86_400_000);
  return length ? (day * 2654435761) % length : 0;
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [list, champs, meta] = await Promise.all([
    attempt(api.getTierList({ locale: locale as 'pt-BR' })),
    attempt(api.getChampions(locale)),
    attempt(api.getMetaFilters()),
  ]);
  const partition = list.ok ? list.data.partition : null;
  const groups = list.ok ? topByRole(list.data.rows) : [];
  const hasTop = groups.some((g) => g.rows.length > 0);
  const champions = champs.ok ? champs.data.champions : [];
  const topS = groups.flatMap((g) => g.rows).find((r) => r.grade === 'S')?.champion;
  const featured = topS ?? champions[dailyIndex(champions.length)];
  const splash = featured
    ? `${DDRAGON_BASE_URL}/cdn/img/champion/splash/${featured.slug}_0.jpg`
    : null;
  const currentPatch = meta.ok ? meta.data.currentPatch : null;
  const strip = champions.length
    ? Array.from(
        { length: Math.min(24, champions.length) },
        (_, i) => champions[(dailyIndex(champions.length) + i * 7) % champions.length]!,
      )
    : [];

  return (
    <div className="grid gap-12 pb-14">
      <section className="relative isolate overflow-hidden border-b border-line">
        {splash && (
          <Image
            src={splash}
            alt=""
            fill
            priority
            unoptimized
            sizes="100vw"
            className="-z-10 object-cover object-[60%_20%] opacity-50"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/85 to-background/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-transparent to-background/40" />
        <div className="mx-auto grid w-full max-w-[1440px] gap-6 px-8 pt-20 pb-16 tablet:px-5 mobile:px-4 mobile:pt-10 mobile:pb-10">
          <div className="flex flex-wrap gap-2">
            {currentPatch && (
              <span className="border border-gold/60 bg-gold/10 px-3 py-1 text-xs font-semibold tracking-wider text-gold uppercase">
                {t('home2.patch', { patch: currentPatch })}
              </span>
            )}
            {champions.length > 0 && (
              <span className="border border-line bg-background/60 px-3 py-1 text-xs text-ink-muted">
                {t('home2.champions', { count: champions.length })}
              </span>
            )}
            <span className="border border-line bg-background/60 px-3 py-1 text-xs text-ink-muted">
              {t('home.eyebrow')}
            </span>
          </div>
          <h1 className="max-w-3xl text-6xl leading-[1.05] font-bold text-ink tablet:text-5xl mobile:text-3xl">
            {t('home.headline')}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-ink-muted mobile:text-base">
            {t('home.subhead')}
          </p>
          <SummonerSearch large />
          <div className="flex flex-wrap gap-3">
            <Link
              href="/tier-list"
              className="inline-flex min-h-11 items-center bg-gold px-5 text-sm font-semibold text-background hover:bg-gold-highlight"
            >
              {t('home.ctaPrimary')}
            </Link>
            <Link
              href="/draft"
              className="inline-flex min-h-11 items-center border border-arc/60 bg-background/50 px-5 text-sm font-semibold text-ink hover:border-gold hover:text-gold"
            >
              {t('nav.draft')}
            </Link>
            <Link
              href="/calendar"
              className="inline-flex min-h-11 items-center border border-line bg-background/50 px-5 text-sm font-semibold text-ink hover:border-gold hover:text-gold"
            >
              {t('nav.calendar')}
            </Link>
          </div>
          {featured && (
            <Link
              href={`/champions/${featured.slug}`}
              className="w-fit text-xs text-ink-muted hover:text-gold"
            >
              ▸ {featured.name}
            </Link>
          )}
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-8 tablet:px-5 mobile:px-4">
        {strip.length > 0 && (
          <section className="grid gap-4">
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-semibold">{t('nav.champions')}</h2>
              <Link href="/champions" className="text-sm text-arc hover:text-gold">
                {t('home2.explore')} →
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

        <section className="grid gap-4">
          <div className="flex items-end justify-between gap-4 tablet:flex-col tablet:items-start">
            <h2 className="text-xl font-semibold text-ink">{t('home.topTitle')}</h2>
            {partition && <UpdatedAt partition={partition} />}
          </div>
          {hasTop ? (
            <div className="grid grid-cols-5 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
              {groups.map((g) => (
                <Card
                  key={g.role}
                  title={
                    <span className="inline-flex items-center gap-2">
                      <RoleIcon role={g.role} size={16} />
                      {t(`roles.${g.role}`)}
                    </span>
                  }
                >
                  <ol className="grid gap-1">
                    {g.rows.map((r) => (
                      <li key={r.champion.id} className="flex items-center justify-between gap-2">
                        <ChampionLink champion={r.champion} size={28} query={{ role: r.role }} />
                        <span className="flex items-center gap-2 text-xs">
                          <span className="tabular text-ink-muted">
                            {percent(r.stats.winRate, locale)}
                          </span>
                          <GradeBadge grade={r.grade} />
                        </span>
                      </li>
                    ))}
                  </ol>
                </Card>
              ))}
            </div>
          ) : (
            <p className="border border-dashed border-line p-6 text-sm text-ink-muted">
              {t('home.topEmpty')}
            </p>
          )}
        </section>

        <section className="grid grid-cols-3 gap-4 tablet:grid-cols-1">
          {(['tier', 'champion', 'summoner'] as const).map((key) => (
            <Card key={key} title={t(`home.features.${key}`)}>
              <p className="text-sm leading-relaxed text-ink-muted">
                {t(`home.features.${key}Text`)}
              </p>
            </Card>
          ))}
        </section>
      </div>
    </div>
  );
}
