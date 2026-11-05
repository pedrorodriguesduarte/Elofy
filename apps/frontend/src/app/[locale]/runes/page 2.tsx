import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { api, attempt } from '@/lib/api';
import { cn } from '@/lib/cn';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'runes' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

export default async function RunesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('runes');
  const [runes, spells] = await Promise.all([
    attempt(api.getRunes(locale)),
    attempt(api.getSpells(locale)),
  ]);
  if (!runes.ok) return <ApiDown />;

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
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
                            className="rounded-full transition group-open:ring-2 group-open:ring-gold hover:scale-105"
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
