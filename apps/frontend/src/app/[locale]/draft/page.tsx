import { type DamageProfile, ROLES, roleSchema } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { WinRate } from '@/components/stats/win-rate';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';
import { percent } from '@/lib/format';
import type { SearchParams } from '@/lib/search-params';
import { normalizeName } from '@/lib/text';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'draft' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

function ProfileBar({
  profile,
  label,
  t,
}: {
  profile: DamageProfile;
  label: string;
  t: (k: string, v?: Record<string, number>) => string;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-xs text-ink-muted">{label}</span>
      <div
        className="flex h-3 w-full overflow-hidden"
        role="img"
        aria-label={`${t('physical')} ${Math.round(profile.physical * 100)}%, ${t('magic')} ${Math.round(profile.magic * 100)}%`}
      >
        <span className="bg-gold" style={{ width: `${profile.physical * 100}%` }} />
        <span className="bg-arc" style={{ width: `${profile.magic * 100}%` }} />
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-gold">
          {t('physical')} {Math.round(profile.physical * 100)}%
        </span>
        <span className="text-arc">
          {t('magic')} {Math.round(profile.magic * 100)}%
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
  const list = (k: string) =>
    Array.isArray(sp[k]) ? (sp[k] as string[]) : typeof sp[k] === 'string' ? [sp[k] as string] : [];
  const one = (k: string) => list(k)[0] ?? '';

  const champions = await attempt(api.getChampions(locale));
  if (!champions.ok) return <ApiDown />;
  const all = champions.data.champions;
  // Aceita nome ("Kai'Sa") ou slug ("Kaisa").
  const toSlug = (text: string) => {
    const n = normalizeName(text);
    return n
      ? (all.find((c) => normalizeName(c.name) === n || normalizeName(c.slug) === n)?.slug ?? null)
      : null;
  };

  const me = one('champion');
  const role = roleSchema.safeParse(one('role')).success ? one('role') : 'MIDDLE';
  const allies = list('ally').filter(Boolean);
  const enemies = list('enemy').filter(Boolean);
  const submitted = Boolean(me);

  let result: Awaited<ReturnType<typeof api.getDraft>> | null = null;
  let error: string | null = null;
  if (submitted) {
    const slugs = [me, ...allies, ...enemies].map(toSlug);
    if (slugs.some((s) => s === null)) error = t('draft.notFound');
    else {
      const r = await attempt(
        api.getDraft({
          champion: slugs[0]!,
          role,
          allies: slugs.slice(1, 1 + allies.length).join(','),
          enemies: slugs.slice(1 + allies.length).join(','),
          locale,
        }),
      );
      if (r.ok) result = r.data;
      else error = r.status === 404 ? t('draft.notFound') : r.message;
    }
  }

  const input = (name: string, value: string, label: string) => (
    <label className="grid gap-1 text-xs text-ink-muted">
      {label}
      <input
        name={name}
        list="champion-list"
        defaultValue={value}
        placeholder={t('draft.placeholder')}
        maxLength={40}
        autoComplete="off"
        className="min-h-11 border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-faint"
      />
    </label>
  );

  return (
    <PageShell>
      <PageHeader title={t('draft.title')} subtitle={t('draft.subtitle')} />
      <form method="get" className="grid gap-4 border border-line bg-surface-raised/50 p-5">
        <datalist id="champion-list">
          {all.map((c) => (
            <option key={c.id} value={c.name} />
          ))}
        </datalist>
        <div className="grid grid-cols-[1fr_200px_auto] items-end gap-3 mobile:grid-cols-1">
          {input('champion', me, t('draft.you'))}
          <label className="grid gap-1 text-xs text-ink-muted">
            {t('draft.role')}
            <select
              name="role"
              defaultValue={role}
              className="min-h-11 border border-line bg-surface px-3 text-sm text-ink"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="min-h-11 bg-gold px-6 text-sm font-semibold text-background hover:bg-gold-highlight"
          >
            {t('draft.submit')}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-6 tablet:grid-cols-1">
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold text-gold">{t('draft.allies')}</legend>
            <div className="grid grid-cols-2 gap-2 mobile:grid-cols-1">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>{input('ally', allies[i] ?? '', `${t('draft.allies')} ${i + 1}`)}</div>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold text-loss">{t('draft.enemies')}</legend>
            <div className="grid grid-cols-2 gap-2 mobile:grid-cols-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i}>
                  {input('enemy', enemies[i] ?? '', `${t('draft.enemies')} ${i + 1}`)}
                </div>
              ))}
            </div>
          </fieldset>
        </div>
      </form>

      {error && <EmptyState title={error} />}

      {result && (
        <div className="grid grid-cols-[340px_1fr] gap-6 tablet:grid-cols-1">
          <div className="grid content-start gap-6">
            <Card title={t('draft.enemyProfile')}>
              <div className="mb-3 flex flex-wrap gap-1">
                {result.enemies.map((c) => (
                  <AssetIcon key={c.id} asset={c} size={36} />
                ))}
              </div>
              <ProfileBar profile={result.enemyProfile} label="" t={(k, v) => t(`draft.${k}`, v)} />
            </Card>
            <Card title={t('draft.allyProfile')}>
              <div className="mb-3 flex flex-wrap gap-1">
                {[result.champion, ...result.allies].map((c) => (
                  <AssetIcon key={c.id} asset={c} size={36} />
                ))}
              </div>
              <ProfileBar profile={result.allyProfile} label="" t={(k, v) => t(`draft.${k}`, v)} />
            </Card>
            <p className="text-xs text-ink-faint">{t('draft.limits')}</p>
          </div>
          <Card title={t('draft.items')}>
            {result.items.length === 0 ? (
              <p className="text-sm text-ink-muted">{t('draft.empty')}</p>
            ) : (
              <ol className="grid gap-2">
                {result.items.map((it, i) => (
                  <li
                    key={it.item.id}
                    className="grid grid-cols-[28px_44px_1fr_auto_auto] items-center gap-3 border-t border-line pt-2 first:border-0 first:pt-0 mobile:grid-cols-[28px_44px_1fr]"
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
                    <div className="text-right text-xs mobile:col-start-3 mobile:text-left">
                      <WinRate stats={it.stats} compact />
                      <span className="tabular text-ink-muted">{percent(it.pickRate, locale)}</span>
                    </div>
                    <ConfidenceBadge seal={it.stats.seal} games={it.stats.games} />
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      )}
    </PageShell>
  );
}
