import type { ProGamesResponse } from '@elofy/shared';
import { getTranslations } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ConfidenceBadge } from '@/components/stats/confidence-badge';
import { WinRate } from '@/components/stats/win-rate';
import { Card } from '@/components/ui/card';
import { DataPending } from '@/components/ui/data-pending';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link } from '@/i18n/navigation';
import { decimal, duration, timeAgo } from '@/lib/format';

/** Jogos públicos de profissionais com o campeão. Itens finais, não a ordem de compra. */
export async function ProGames({ data, locale }: { data: ProGamesResponse; locale: string }) {
  const t = await getTranslations('pro');
  const roles = await getTranslations('roles');
  const tp = await getTranslations('pending');
  const losses = data.stats.games - data.stats.wins;

  return (
    <Card
      title={t('title')}
      action={
        data.updatedAt ? (
          <span className="text-xs text-ink-faint">{timeAgo(data.updatedAt, locale)}</span>
        ) : null
      }
    >
      <div className="grid gap-5">
        <p className="text-sm text-ink-muted">{t('subtitle')}</p>
        {data.sample === 0 ? (
          // Sem hora de atualização = a fonte nunca respondeu: é dado que não chegou, não ausência.
          data.updatedAt ? (
            <p className="text-sm text-ink-muted">{t('empty')}</p>
          ) : (
            <DataPending
              compact
              badge={tp('badge')}
              title={tp('proTitle')}
              footer={`${tp('neverSynced')} ${data.attribution}`.trim()}
            >
              {tp('proBody')}
            </DataPending>
          )
        ) : (
          <>
            <dl className="grid grid-cols-4 gap-4 border border-line bg-white/[0.03] p-4 tablet:grid-cols-2 mobile:grid-cols-1">
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('winRate')}</dt>
                <dd className="flex items-center gap-3">
                  <WinRate stats={data.stats} />
                  <span className="text-xs text-ink-muted">
                    {t('record', { wins: data.stats.wins, losses })}
                  </span>
                  <ConfidenceBadge seal={data.stats.seal} games={data.stats.games} />
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('kda')}</dt>
                <dd className="tabular text-xl font-semibold">{decimal(data.kda, locale)}</dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('keystone')}</dt>
                <dd className="flex min-h-11 items-center gap-2">
                  {data.keystone ? (
                    <>
                      <AssetIcon asset={data.keystone} size={32} />
                      <span className="text-sm">{data.keystone.name}</span>
                    </>
                  ) : (
                    <span className="text-sm text-ink-faint">—</span>
                  )}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t('items')}</dt>
                <dd className="flex min-h-11 flex-wrap items-center gap-1">
                  {data.commonItems.length === 0 ? (
                    <span className="text-sm text-ink-faint">—</span>
                  ) : (
                    data.commonItems.map((item) => (
                      <AssetIcon key={item.name} asset={item} size={32} />
                    ))
                  )}
                </dd>
              </div>
            </dl>
            <ul className="grid gap-2">
              {data.games.map((game) => (
                <li
                  key={game.id}
                  className="grid grid-cols-[96px_minmax(0,1.1fr)_auto_minmax(0,0.8fr)_88px_36px_minmax(0,1.3fr)] items-center gap-3 border border-line px-3 py-2 tablet:grid-cols-1 mobile:py-3"
                >
                  <div className="grid">
                    <span className="text-xs text-ink-muted">{timeAgo(game.playedAt, locale)}</span>
                    <span className="tabular text-sm">
                      {game.lengthSeconds !== null ? duration(game.lengthSeconds) : '—'}
                    </span>
                  </div>
                  <div className="flex min-h-11 items-center gap-2">
                    {game.region && (
                      <span className="border border-line px-1.5 py-0.5 text-[10px] tracking-wider text-gold">
                        {game.region}
                      </span>
                    )}
                    <span className="grid">
                      <span className="truncate font-semibold">{game.player}</span>
                      <span className="truncate text-xs text-ink-muted">{game.team}</span>
                    </span>
                  </div>
                  <span className="inline-flex min-h-11 items-center gap-1 text-ink-muted">
                    <RoleIcon role={game.role} size={16} />
                    <span className="text-xs">{roles(game.role)}</span>
                  </span>
                  <div className="flex min-h-11 items-center gap-2">
                    <span className="text-xs text-ink-faint">{t('vs')}</span>
                    {game.opponent ? (
                      game.opponent.slug ? (
                        <Link
                          href={`/champions/${game.opponent.slug}`}
                          className="inline-flex items-center gap-2 text-sm text-ink hover:text-gold"
                        >
                          <AssetIcon asset={game.opponent} size={28} />
                          <span className="truncate">{game.opponent.name}</span>
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-sm">
                          <AssetIcon asset={game.opponent} size={28} />
                          {game.opponent.name}
                        </span>
                      )
                    ) : (
                      <span className="text-sm text-ink-faint">—</span>
                    )}
                  </div>
                  <span
                    className={`tabular text-sm font-semibold ${game.win === true ? 'text-win' : game.win === false ? 'text-loss' : 'text-ink'}`}
                  >
                    {game.kills}/{game.deaths}/{game.assists}
                  </span>
                  {game.keystone ? (
                    <AssetIcon asset={game.keystone} size={28} />
                  ) : (
                    <span className="text-ink-faint">—</span>
                  )}
                  <span className="flex flex-wrap items-center gap-1">
                    {game.items.map((item, index) => (
                      <AssetIcon key={`${item.name}-${index}`} asset={item} size={28} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-xs text-ink-faint">{data.attribution}</p>
      </div>
    </Card>
  );
}
