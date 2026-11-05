import { championQuerySchema } from '@elofy/shared';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { AssetIcon } from '@/components/champion/asset-icon';
import { SkillKey } from '@/components/champion/build-option-list';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { WinRate } from '@/components/stats/win-rate';
import { ApiDown } from '@/components/ui/api-down';
import { PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';
import { PrintButton } from '@/components/ui/print-button';
import { api, attempt } from '@/lib/api';
import { dateTime, percent, toQuery } from '@/lib/format';
import { parseFilters, type SearchParams } from '@/lib/search-params';
import { buildSheet } from '@/lib/sheet';

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: SearchParams };

export const metadata = { robots: { index: false } };

export default async function SheetPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!/^[A-Za-z0-9]{1,40}$/.test(slug)) notFound();
  const raw = await searchParams;
  const broadcast = raw.view === 'broadcast';
  const filters = parseFilters(championQuerySchema, raw);
  const opponent =
    typeof raw.opponent === 'string' && /^[A-Za-z0-9]{1,40}$/.test(raw.opponent)
      ? raw.opponent
      : undefined;
  const t = await getTranslations();
  const result = await attempt(
    api.getChampion(slug, { ...filters, locale: locale as typeof filters.locale }),
  );
  if (!result.ok) return result.status === 404 ? notFound() : <ApiDown />;
  const s = buildSheet(result.data, opponent);
  const pngQuery = toQuery({ ...filters, locale, opponent });

  const row = (label: string, content: React.ReactNode) => (
    <div className="grid grid-cols-[160px_1fr] items-center gap-4 border-t border-line py-3 mobile:grid-cols-1 mobile:gap-1">
      <dt className="text-xs text-ink-muted uppercase">{label}</dt>
      <dd className="flex flex-wrap items-center gap-2">{content}</dd>
    </div>
  );
  const icons = (parts: { id: number; name: string; image: string | null }[] | undefined) =>
    parts?.length ? (
      parts.map((p, i) => <AssetIcon key={`${p.id}-${i}`} asset={p} size={36} />)
    ) : (
      <span className="text-sm text-ink-faint">—</span>
    );

  return (
    <PageShell>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <form method="get" className="flex items-end gap-2">
          {Object.entries({
            role: s.role ?? '',
            tier: filters.tier ?? '',
            patch: filters.patch ?? '',
            queue: filters.queue,
          }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
          <label className="grid gap-1 text-xs text-ink-muted">
            {t('sheet.pickOpponent')}
            <select
              name="opponent"
              defaultValue={opponent ?? ''}
              className="min-h-11 min-w-48 border border-line bg-surface px-3 text-sm text-ink"
            >
              <option value="">—</option>
              {result.data.matchups.map((m) => (
                <option key={m.opponent.id} value={m.opponent.slug}>
                  {m.opponent.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="min-h-11 border border-line px-4 text-sm text-ink hover:border-gold"
          >
            {t('filters.apply')}
          </button>
        </form>
        <div className="flex gap-2">
          <Link
            href={{
              pathname: `/champions/${slug}/sheet`,
              query: {
                ...(filters.role ? { role: filters.role } : {}),
                ...(filters.tier ? { tier: filters.tier } : {}),
                ...(filters.patch ? { patch: filters.patch } : {}),
                ...(filters.queue ? { queue: String(filters.queue) } : {}),
                ...(opponent ? { opponent } : {}),
                ...(broadcast ? {} : { view: 'broadcast' }),
              },
            }}
            className="inline-flex min-h-11 items-center border border-line px-4 text-sm text-ink hover:border-gold"
          >
            {broadcast ? t('sheet.broadcastOff') : t('sheet.broadcast')}
          </Link>
          <PrintButton label={t('sheet.print')} />
          <a
            href={`/api/sheet/${result.data.champion.slug}${pngQuery}`}
            download
            className="inline-flex min-h-11 items-center border border-arc/50 px-4 text-sm text-ink hover:border-gold"
          >
            {t('sheet.download')}
          </a>
        </div>
      </div>

      <article
        className={
          broadcast
            ? 'mx-auto w-full max-w-3xl border border-gold/30 bg-surface-raised p-8 text-lg text-ink mobile:p-4'
            : 'mx-auto w-full max-w-3xl border border-gold/30 bg-surface-raised p-8 text-ink mobile:p-4'
        }
      >
        <header className="flex items-center gap-4">
          <AssetIcon asset={s.champion} size={72} />
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">
              {s.champion.name}{' '}
              {s.role && <span className="text-gold">· {t(`roles.${s.role}`)}</span>}
            </h1>
            {s.partition && (
              <p className="text-sm text-ink-muted">
                {t(`tiers.${s.partition.tier}` as 'tiers.GOLD')} · patch {s.partition.patch} ·{' '}
                {s.partition.platform}
              </p>
            )}
          </div>
          {s.summary && (
            <div className="text-right">
              <WinRate stats={s.summary.stats} />
              <ConfidenceBadge seal={s.summary.stats.seal} games={s.summary.stats.games} />
            </div>
          )}
        </header>

        {s.vs && (
          <div className="mt-6 flex items-center gap-3 border border-arc/40 bg-arc/5 p-3">
            <span className="text-xs text-ink-muted uppercase">{t('sheet.vs')}</span>
            <AssetIcon asset={s.vs.opponent} size={36} />
            <span className="font-medium">{s.vs.opponent.name}</span>
            <span className="ml-auto flex items-center gap-3">
              <WinRate stats={s.vs.stats} compact />
              <ConfidenceBadge seal={s.vs.stats.seal} games={s.vs.stats.games} />
            </span>
          </div>
        )}

        <dl className="mt-6">
          {row(t('champion.keystone'), icons(s.keystone?.parts))}
          {row(t('champion.runePages'), icons(s.runePage?.parts))}
          {row(t('champion.spells'), icons(s.spells?.parts))}
          {row(t('champion.startItems'), icons(s.startItems?.parts))}
          {row(t('champion.coreBuild'), icons(s.coreBuild?.parts))}
          {row(
            t('champion.skillMax'),
            s.skillMax ? (
              <SkillKey value={s.skillMax.key} />
            ) : (
              <span className="text-sm text-ink-faint">—</span>
            ),
          )}
          {row(
            t('champion.best'),
            s.best.map((m) => (
              <span key={m.opponent.id} className="inline-flex items-center gap-1 text-sm">
                <AssetIcon asset={m.opponent} size={28} /> {percent(m.stats.winRate, locale)}
              </span>
            )),
          )}
          {row(
            t('champion.worst'),
            s.worst.map((m) => (
              <span key={m.opponent.id} className="inline-flex items-center gap-1 text-sm">
                <AssetIcon asset={m.opponent} size={28} /> {percent(m.stats.winRate, locale)}
              </span>
            )),
          )}
        </dl>
        <footer className="mt-6 text-xs text-ink-faint">
          {t('sheet.generated', { date: dateTime(new Date().toISOString(), locale) })}
          {s.partition?.updatedAt &&
            ` · ${t('stats.updatedAt', { date: dateTime(s.partition.updatedAt, locale) })}`}
        </footer>
      </article>
    </PageShell>
  );
}
