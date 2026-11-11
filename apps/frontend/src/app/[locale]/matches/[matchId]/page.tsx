import { type Role, ROLES } from '@elofy/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AssetIcon } from '@/components/champion/asset-icon';
import { ApiDown } from '@/components/ui/api-down';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { duration, integer, timeAgo } from '@/lib/format';
import type { SearchParams } from '@/lib/search-params';
import type { MatchDetail } from '@elofy/shared';
import { isPlatform } from '@/lib/region';
import { withRegion } from '@/lib/region-server';

type Props = {
  params: Promise<{ locale: string; matchId: string }>;
  searchParams: SearchParams;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { matchId } = await params;
  return { title: `${matchId} · Elofy`, robots: { index: false } };
}

const KNOWN_QUEUES = new Set([420, 440, 400, 430, 450, 490]);

export default async function MatchPage({ params, searchParams }: Props) {
  const { locale, matchId } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await withRegion(await searchParams);
  // O id da partida já diz a região (BR1_..., KR_...); senão, URL > região lembrada > BR1.
  const prefix = matchId.split('_')[0];
  const platform = isPlatform(prefix) ? prefix : sp.platform;
  const riotId = typeof sp.riotId === 'string' ? sp.riotId : undefined;
  const result = await attempt(api.getMatch(matchId, { platform, riotId, locale }));
  if (!result.ok) return <ApiDown />;
  const match = result.data;
  const queue = KNOWN_QUEUES.has(match.queueId) ? match.queueId : 'other';

  const team = (id: number) =>
    match.players
      .filter((player) => player.teamId === id)
      .sort((a, b) => roleOrder(a.role) - roleOrder(b.role));

  return (
    <PageShell>
      <PageHeader
        title={t('match.title')}
        subtitle={`${t(`summoner.queue.${queue}` as 'summoner.queue.420')} · ${duration(match.durationSec)} · ${timeAgo(match.startedAt, locale)}`}
      />
      <div className="grid grid-cols-2 gap-4 tablet:grid-cols-1">
        <Team
          title={t('match.blue')}
          players={team(100)}
          youLabel={t('match.you')}
          tItems={t('match.items')}
          tRunes={t('match.runes')}
          line={(player) =>
            t('match.stats', {
              cs: player.cs,
              gold: integer(player.goldEarned, locale),
              damage: integer(player.damageToChampions, locale),
              vision: integer(Math.round(player.visionScore), locale),
            })
          }
        />
        <Team
          title={t('match.red')}
          players={team(200)}
          youLabel={t('match.you')}
          tItems={t('match.items')}
          tRunes={t('match.runes')}
          line={(player) =>
            t('match.stats', {
              cs: player.cs,
              gold: integer(player.goldEarned, locale),
              damage: integer(player.damageToChampions, locale),
              vision: integer(Math.round(player.visionScore), locale),
            })
          }
        />
      </div>
      {riotId && (
        <Link
          href={{ pathname: '/summoner', query: { riotId, platform } }}
          className="inline-flex min-h-11 items-center text-sm text-arc hover:text-gold"
        >
          {t('match.back')}
        </Link>
      )}
    </PageShell>
  );
}

function roleOrder(role: Role | null): number {
  return role ? ROLES.indexOf(role) : 9;
}

function Team({
  title,
  players,
  youLabel,
  line,
  tItems,
  tRunes,
}: {
  title: string;
  players: MatchDetail['players'];
  youLabel: string;
  line: (player: MatchDetail['players'][number]) => string;
  tItems: string;
  tRunes: string;
}) {
  const win = players[0]?.win;
  return (
    <section className="grid content-start gap-2 border border-line bg-surface-raised/70 p-4">
      <h2 className={`text-sm font-semibold ${win ? 'text-win' : 'text-loss'}`}>{title}</h2>
      <ul className="grid gap-3">
        {players.map((player) => (
          <li
            key={`${player.teamId}-${player.champion.id}`}
            className={`grid gap-2 border-l-2 pl-3 ${player.you ? 'border-gold' : 'border-transparent'}`}
          >
            <div className="flex items-center gap-3">
              <AssetIcon asset={player.champion} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {player.champion.name}
                  {player.you && <span className="ml-2 text-xs text-gold">{youLabel}</span>}
                </p>
                <p className="truncate text-xs text-ink-muted">
                  {player.name ?? '—'}
                  {player.level !== null ? ` · ${player.level}` : ''}
                </p>
              </div>
              <p className="tabular text-sm font-semibold">
                {player.kills} / <span className="text-loss">{player.deaths}</span> /{' '}
                {player.assists}
              </p>
            </div>
            <p className="tabular text-xs text-ink-muted">{line(player)}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex gap-0.5">
                {player.spells.map((spell, index) => (
                  <AssetIcon key={`${spell.id}-${index}`} asset={spell} size={24} />
                ))}
              </span>
              <span className="flex gap-0.5" aria-label={tItems}>
                {player.items.map((item, index) =>
                  item ? (
                    <AssetIcon key={`${item.id}-${index}`} asset={item} size={28} />
                  ) : (
                    <span
                      key={`empty-${index}`}
                      className="inline-block size-7 border border-dashed border-line"
                    />
                  ),
                )}
              </span>
              <span className="mx-0.5 h-7 w-px bg-line" aria-hidden />
              {player.trinket ? (
                <AssetIcon asset={player.trinket} size={28} />
              ) : (
                <span className="inline-block size-7 border border-dashed border-line" />
              )}
            </div>
            {player.runes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1" aria-label={tRunes}>
                {player.primaryStyle && <AssetIcon asset={player.primaryStyle} size={22} />}
                {player.runes.slice(0, 4).map((rune, index) => (
                  <AssetIcon key={`p-${rune.id}-${index}`} asset={rune} size={22} />
                ))}
                <span className="mx-1 h-5 w-px bg-line" aria-hidden />
                {player.secondaryStyle && <AssetIcon asset={player.secondaryStyle} size={22} />}
                {player.runes.slice(4).map((rune, index) => (
                  <AssetIcon key={`s-${rune.id}-${index}`} asset={rune} size={22} />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
