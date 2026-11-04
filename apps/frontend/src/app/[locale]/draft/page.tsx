import {
  type DamageProfile,
  type DraftResponse,
  type Role,
  ROLES,
  roleSchema,
} from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { DraftBoard, type DraftInitial } from '@/components/draft/draft-board';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { WinRate } from '@/components/stats/win-rate';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { percent } from '@/lib/format';
import type { SearchParams } from '@/lib/search-params';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };
const SLUG = /^[A-Za-z0-9]{1,40}$/;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'draft' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

function ProfileBar({
  profile,
  t,
}: {
  profile: DamageProfile;
  t: (k: string, v?: Record<string, number>) => string;
}) {
  const phys = Math.round(profile.physical * 100);
  return (
    <div className="grid gap-2">
      <div
        className="flex h-3 w-full overflow-hidden"
        role="img"
        aria-label={`${t('physical')} ${phys}%, ${t('magic')} ${100 - phys}%`}
      >
        <span className="bg-gold" style={{ width: `${phys}%` }} />
        <span className="bg-arc" style={{ width: `${100 - phys}%` }} />
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-gold">
          {t('physical')} {phys}%
        </span>
        <span className="text-arc">
          {t('magic')} {100 - phys}%
        </span>
      </div>
      <span className="text-xs text-ink-muted">
        {t('tanks', { n: profile.tanks })} · {t('assassins', { n: profile.assassins })}
      </span>
    </div>
  );
}

export default async function DraftPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await searchParams;
  const one = (k: string) => {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    return typeof s === 'string' && SLUG.test(s) ? s : undefined;
  };

  const champions = await attempt(api.getChampions(locale));
  if (!champions.ok) return <ApiDown />;

  const me: Role = roleSchema.safeParse(sp.me).success ? (sp.me as Role) : 'MIDDLE';
  const initial: DraftInitial = { me, ally: {}, enemy: {} };
  for (const r of ROLES) {
    const a = one(`ally_${r}`);
    const e = one(`enemy_${r}`);
    if (a) initial.ally[r] = a;
    if (e) initial.enemy[r] = e;
  }
  const myChampion = initial.ally[me];

  let result: DraftResponse | null = null;
  let error: string | null = null;
  if (myChampion) {
    const allies = ROLES.filter((r) => r !== me)
      .map((r) => initial.ally[r])
      .filter(Boolean)
      .join(',');
    const enemies = ROLES.map((r) => initial.enemy[r])
      .filter(Boolean)
      .join(',');
    const r = await attempt(
      api.getDraft({ champion: myChampion, role: me, allies, enemies, locale }),
    );
    if (r.ok) result = r.data;
    else error = r.status === 404 ? t('draft.notFound') : r.message;
  }
  const bySlug = new Map(champions.data.champions.map((c) => [c.slug, c]));
  const opponent = initial.enemy[me] ? bySlug.get(initial.enemy[me]!) : undefined;
  const tp = (k: string, v?: Record<string, number>) => t(`draft.${k}`, v);

  return (
    <PageShell>
      <PageHeader title={t('draft.title')} subtitle={t('draft.subtitle')} />
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 tablet:grid-cols-1">
        <DraftBoard
          champions={champions.data.champions}
          rolesSample={champions.data.rolesSample}
          initial={initial}
        />

        <div className="grid content-start gap-6">
          {error && <EmptyState title={error} />}
          {!result && !error && (
            <div className="grid place-items-center border border-dashed border-line p-10 text-center text-sm text-ink-muted">
              <RoleIcon role={me} size={40} className="mb-3 text-gold" />
              {t('draftBoard.pickSlot')}
            </div>
          )}
          {result && (
            <>
              <Card
                title={
                  <span className="inline-flex items-center gap-2">
                    <RoleIcon role={result.role} size={16} /> {t('draft.core')}
                  </span>
                }
                action={
                  <Link
                    href={`/champions/${result.champion.slug}?role=${result.role}`}
                    className="text-xs text-arc hover:text-gold"
                  >
                    {result.champion.name} →
                  </Link>
                }
              >
                <div className="mb-4 flex items-center gap-3">
                  <AssetIcon asset={result.champion} size={56} className="border border-gold/50" />
                  {opponent && (
                    <>
                      <span className="text-xs text-ink-faint">vs</span>
                      <AssetIcon asset={opponent} size={44} className="border border-loss/50" />
                      <span className="text-xs text-ink-muted">
                        {tp('laneOpponent')}: {opponent.name}
                      </span>
                    </>
                  )}
                </div>
                <p className="mb-4 border-l-2 border-arc/60 bg-arc/5 px-3 py-2 text-xs text-ink-muted">
                  {result.source === 'attributes' ? tp('sourceAttributes') : tp('sourceStats')}
                </p>
                {result.items.length === 0 ? (
                  <p className="text-sm text-ink-muted">{tp('empty')}</p>
                ) : (
                  <ol className="grid gap-2">
                    {result.boots && (
                      <li className="grid grid-cols-[28px_44px_1fr] items-center gap-3">
                        <span className="text-ink-faint">👟</span>
                        <AssetIcon asset={result.boots} size={40} />
                        <span className="text-sm">
                          {result.boots.name}{' '}
                          <span className="text-xs text-ink-faint">· {tp('boots')}</span>
                        </span>
                      </li>
                    )}
                    {result.items.map((it, i) => (
                      <li
                        key={it.item.id}
                        className="grid grid-cols-[28px_44px_1fr_auto] items-center gap-3 border-t border-line pt-2 mobile:grid-cols-[28px_44px_1fr]"
                      >
                        <span className="tabular text-ink-faint">{i + 1}</span>
                        <AssetIcon asset={it.item} size={40} />
                        <div className="grid gap-1">
                          <span className="text-sm font-medium">{it.item.name}</span>
                          <span className="flex flex-wrap gap-1">
                            {it.reasons.map((r) => (
                              <span
                                key={r}
                                className={`border px-1.5 py-0.5 text-[11px] ${r === 'lowSample' ? 'border-loss/40 text-loss' : r.startsWith('vs') ? 'border-arc/50 text-arc' : 'border-line text-ink-muted'}`}
                              >
                                {t(`draft.reasons.${r}`)}
                              </span>
                            ))}
                          </span>
                        </div>
                        {it.stats && (
                          <div className="grid justify-items-end gap-1 text-xs mobile:col-start-3 mobile:justify-items-start">
                            <WinRate stats={it.stats} compact />
                            {it.pickRate !== null && (
                              <span className="tabular text-ink-muted">
                                {percent(it.pickRate, locale)}
                              </span>
                            )}
                            <ConfidenceBadge seal={it.stats.seal} games={it.stats.games} />
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
              <div className="grid grid-cols-2 gap-6 mobile:grid-cols-1">
                <Card title={tp('enemyProfile')}>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {result.enemies.map((c) => (
                      <AssetIcon key={c.id} asset={c} size={32} />
                    ))}
                  </div>
                  <ProfileBar profile={result.enemyProfile} t={tp} />
                </Card>
                <Card title={tp('allyProfile')}>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {[result.champion, ...result.allies].map((c) => (
                      <AssetIcon key={c.id} asset={c} size={32} />
                    ))}
                  </div>
                  <ProfileBar profile={result.allyProfile} t={tp} />
                </Card>
              </div>
              <p className="text-xs text-ink-faint">{tp('limits')}</p>
            </>
          )}
        </div>
      </div>
    </PageShell>
  );
}
