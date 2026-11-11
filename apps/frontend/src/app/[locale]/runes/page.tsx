import { type AppLocale, championQuerySchema, ROLES, type Role } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { FilterBar } from '@/components/filters/filter-bar';
import { RunePick } from '@/components/filters/rune-pick';
import { UpdatedAt } from '@/components/stats/updated-at';
import { RoleTabs } from '@/components/filters/role-tabs';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';
import { cn } from '@/lib/cn';
import { parseFilters, type SearchParams } from '@/lib/search-params';
import { withRegion } from '@/lib/region-server';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'runes' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

export default async function RunesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('runes');
  const roles = await getTranslations('roles');
  const sp = await withRegion(await searchParams);
  const championSlug =
    typeof sp.champion === 'string' && /^[A-Za-z0-9]{1,40}$/.test(sp.champion)
      ? sp.champion
      : undefined;
  const role: Role = (ROLES as readonly string[]).includes(String(sp.role))
    ? (sp.role as Role)
    : 'MIDDLE';
  const filters = parseFilters(championQuerySchema, sp);
  const [runes, spells, roster, meta, champion] = await Promise.all([
    attempt(api.getRunes(locale)),
    attempt(api.getSpells(locale)),
    attempt(api.getChampions(locale)),
    attempt(api.getMetaFilters()),
    championSlug
      ? attempt(
          api.getChampion(championSlug, {
            role,
            platform: filters.platform,
            queue: filters.queue,
            ...(filters.tier ? { tier: filters.tier } : {}),
            ...(filters.patch ? { patch: filters.patch } : {}),
            locale: locale as AppLocale,
          }),
        )
      : Promise.resolve(null),
  ]);
  if (!runes.ok) return <ApiDown />;
  const marked = new Set(
    champion?.ok ? (champion.data.builds?.runePage[0]?.parts.map((part) => part.id) ?? []) : [],
  );
  const markedName = champion?.ok ? champion.data.champion.name : null;
  // Partição usada para marcar a árvore (no automático, a mais recente com jogos do campeão).
  const used = champion?.ok && marked.size > 0 ? champion.data.partition : null;

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <div className="flex flex-wrap items-end gap-4">
        {roster.ok && (
          <RunePick
            value={championSlug}
            champions={roster.data.champions.map((item) => ({
              slug: item.slug,
              name: item.name,
              image: item.image,
            }))}
          />
        )}
        <RoleTabs current={role} allowAll={false} />
      </div>
      <FilterBar
        partitions={meta.ok ? meta.data.partitions : []}
        realPatches={meta.ok ? meta.data.patches : []}
        fields={['platform', 'tier', 'patch', 'queue']}
        values={{ ...filters, role }}
      />
      {markedName && used && (
        <div className="flex flex-wrap items-center gap-3 border-l-2 border-gold bg-gold/5 px-3 py-2 text-sm text-ink">
          <span>{t('applied', { champion: markedName, role: roles(role) })}</span>
          <UpdatedAt partition={used} />
        </div>
      )}
      {championSlug && !used && (
        <p role="status" className="border-l-2 border-line px-3 py-2 text-sm text-ink-muted">
          {t('noBuild')}
        </p>
      )}
      {championSlug && <p className="text-xs text-ink-faint">{t('noOpponent')}</p>}
      {runes.data.trees.length === 0 ? (
        <EmptyState title={t('empty')} />
      ) : (
        <div className="grid grid-cols-5 gap-4 tablet:grid-cols-2 mobile:grid-cols-1">
          {runes.data.trees.map((tree) => (
            <section
              key={tree.id}
              className="grid content-start gap-4 border border-line bg-surface-raised/70 p-4"
            >
              <header className="flex items-center gap-3">
                <AssetIcon asset={tree} size={36} />
                <h2 className="font-semibold">{tree.name}</h2>
              </header>
              {tree.rows.map((row, i) => (
                <ul
                  key={i}
                  className={cn('flex flex-wrap gap-2', i === 0 && 'border-b border-line pb-4')}
                >
                  {row.map((rune) => (
                    <li key={rune.id}>
                      <details className="group">
                        <summary className="list-none cursor-pointer" title={rune.name}>
                          <AssetIcon
                            asset={rune}
                            size={i === 0 ? 52 : 36}
                            className={cn(
                              'rounded-full transition group-open:ring-2 group-open:ring-gold hover:scale-105',
                              marked.has(rune.id) && 'ring-2 ring-gold',
                            )}
                          />
                        </summary>
                        <div className="mt-2 w-56 border border-line bg-surface p-3 text-xs">
                          <p className="font-semibold text-gold">{rune.name}</p>
                          <p className="mt-1 text-ink-muted whitespace-pre-line">
                            {rune.description}
                          </p>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              ))}
            </section>
          ))}
        </div>
      )}
      {spells.ok && spells.data.spells.length > 0 && (
        <Card title={t('spells')}>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
            {spells.data.spells.map((s) => (
              <li key={s.id} className="flex items-start gap-3">
                <AssetIcon asset={s} size={44} />
                <div>
                  <p className="text-sm font-semibold">{s.name}</p>
                  <p className="text-xs text-ink-muted">{s.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </PageShell>
  );
}
