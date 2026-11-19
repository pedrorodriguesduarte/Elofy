import { tierListQuerySchema } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FilterBar } from '@/components/filters/filter-bar';
import { RoleTabs } from '@/components/filters/role-tabs';
import { NoSample } from '@/components/stats/no-sample';
import { UpdatedAt } from '@/components/stats/updated-at';
import { TierGrid } from '@/components/tier-list/tier-grid';
import { TierTable } from '@/components/tier-list/tier-table';
import { Card } from '@/components/ui/card';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { parseFilters, type SearchParams } from '@/lib/search-params';
import { ApiDown } from '@/components/ui/api-down';
import { withRegion } from '@/lib/region-server';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'tierList' });
  return { title: `${t('title')} · Elofy` };
}

export default async function TierListPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const raw = await withRegion(await searchParams);
  const broadcast = raw.view === 'broadcast';
  const layout = broadcast || raw.layout === 'table' ? 'table' : 'grid';
  const filters = parseFilters(tierListQuerySchema, raw);

  const [list, meta] = await Promise.all([
    attempt(api.getTierList({ ...filters, locale: locale as typeof filters.locale })),
    attempt(api.getMetaFilters()),
  ]);
  if (!list.ok) return <ApiDown />;

  const { partition, rows } = list.data;
  const query: Record<string, string> = {};
  if (partition) {
    query.platform = partition.platform;
    query.tier = partition.tier;
    query.patch = partition.patch;
    query.queue = partition.queue;
  }

  return (
    <PageShell>
      <PageHeader
        title={t('tierList.title')}
        subtitle={
          partition
            ? t('tierList.subtitle', {
                tier: t(`tiers.${partition.tier}` as 'tiers.GOLD'),
                queue: t(`filters.queues.${partition.queue}`),
                patch: partition.patch,
                platform: t(`filters.platforms.${partition.platform}` as 'filters.platforms.BR1'),
              })
            : undefined
        }
        aside={partition && <UpdatedAt partition={partition} />}
      />
      <div className="flex flex-wrap items-end gap-4">
        <RoleTabs current={filters.role} />
        <Link
          href={{
            pathname: '/tier-list',
            query: {
              ...(filters.platform ? { platform: filters.platform } : {}),
              ...(filters.role ? { role: filters.role } : {}),
              ...(filters.tier ? { tier: filters.tier } : {}),
              ...(filters.patch ? { patch: filters.patch } : {}),
              ...(filters.queue ? { queue: String(filters.queue) } : {}),
              ...(broadcast ? {} : { view: 'broadcast' }),
            },
          }}
          className="inline-flex min-h-11 items-center border border-line px-3 text-sm text-ink hover:border-gold"
        >
          {broadcast ? t('tierList.broadcastOff') : t('tierList.broadcast')}
        </Link>
        <FilterBar
          partitions={meta.ok ? meta.data.partitions : []}
          realPatches={meta.ok ? meta.data.patches : []}
          values={{
            platform: filters.platform,
            role: filters.role,
            tier: filters.tier,
            patch: filters.patch,
            queue: filters.queue,
          }}
          fields={['platform', 'tier', 'patch', 'queue']}
        />
      </div>
      {rows.length === 0 ? (
        <NoSample partitions={meta.ok ? meta.data.partitions : []} filters={filters} />
      ) : (
        <>
          {/* Grade por nota (padrão) ou tabela com todos os números; a transmissão usa a tabela. */}
          {!broadcast && (
            <nav aria-label={t('tierList.layout')} className="flex w-fit border border-line">
              {(['grid', 'table'] as const).map((mode) => (
                <Link
                  key={mode}
                  href={{
                    pathname: '/tier-list',
                    query: {
                      ...Object.fromEntries(
                        Object.entries(raw).filter(
                          (e): e is [string, string] => typeof e[1] === 'string',
                        ),
                      ),
                      layout: mode,
                    },
                  }}
                  scroll={false}
                  aria-current={layout === mode ? 'true' : undefined}
                  className={
                    layout === mode
                      ? 'inline-flex min-h-11 items-center bg-gold/15 px-4 text-sm font-semibold text-gold'
                      : 'inline-flex min-h-11 items-center px-4 text-sm text-ink-muted hover:text-ink'
                  }
                >
                  {mode === 'grid' ? t('tierList.layoutGrid') : t('tierList.layoutTable')}
                </Link>
              ))}
            </nav>
          )}
          {layout === 'grid' ? (
            <TierGrid rows={rows} query={query} />
          ) : (
            <TierTable rows={rows} query={query} broadcast={broadcast} />
          )}
        </>
      )}
      <Card title={t('tierList.method')}>
        <p className="max-w-4xl text-sm leading-relaxed text-ink-muted">
          {t('tierList.methodText')}
        </p>
      </Card>
    </PageShell>
  );
}
