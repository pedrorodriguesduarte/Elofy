import { ROLES, type TierListRow } from '@elofy/shared';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ChampionLink } from '@/components/champion/champion-avatar';
import { GradeBadge } from '@/components/stats/grade-badge';
import { UpdatedAt } from '@/components/stats/updated-at';
import { SummonerSearch } from '@/components/summoner/summoner-search';
import { sortRows } from '@/lib/tier-sort';
import { Card } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { percent } from '@/lib/format';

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

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const list = await attempt(api.getTierList({ locale: locale as 'pt-BR' }));
  const partition = list.ok ? list.data.partition : null;
  const groups = list.ok ? topByRole(list.data.rows) : [];
  const hasTop = groups.some((g) => g.rows.length > 0);

  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-8 py-14 tablet:px-5 tablet:py-10 mobile:gap-8 mobile:px-4 mobile:py-8">
      <section className="grid gap-6">
        <p className="text-sm font-medium tracking-[0.18em] text-gold uppercase">
          {t('home.eyebrow')}
        </p>
        <h1 className="max-w-4xl text-5xl leading-tight font-semibold text-ink tablet:text-4xl mobile:text-3xl">
          {t('home.headline')}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-ink-muted mobile:text-base">
          {t('home.subhead')}
        </p>
        <SummonerSearch large />
        <div className="flex flex-wrap gap-3">
          <Link
            href="/tier-list"
            className="inline-flex min-h-11 items-center border border-gold/60 px-5 text-sm font-semibold text-gold hover:bg-gold hover:text-background"
          >
            {t('home.ctaPrimary')}
          </Link>
          <Link
            href="/draft"
            className="inline-flex min-h-11 items-center border border-arc/50 px-5 text-sm font-semibold text-ink hover:border-gold hover:text-gold"
          >
            {t('nav.draft')}
          </Link>
        </div>
      </section>

      <section className="grid gap-4">
        <div className="flex items-end justify-between gap-4 tablet:flex-col tablet:items-start">
          <h2 className="text-xl font-semibold text-ink">{t('home.topTitle')}</h2>
          {partition && <UpdatedAt partition={partition} />}
        </div>
        {hasTop ? (
          <div className="grid grid-cols-5 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
            {groups.map((g) => (
              <Card key={g.role} title={t(`roles.${g.role}`)}>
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
  );
}
