import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ScoreboardTeam, type ScoreboardLabels } from '@/components/match/scoreboard-team';
import { ApiDown } from '@/components/ui/api-down';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import { duration, integer, timeAgo } from '@/lib/format';
import { isPlatform } from '@/lib/region';
import { withRegion } from '@/lib/region-server';
import { orderTeam } from '@/lib/scoreboard';
import type { SearchParams } from '@/lib/search-params';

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
  if (!result.ok) {
    // A API pode estar no ar e a Riot recusar (chave expirada, limite): dizer qual dos dois.
    if (result.status === 404 || result.status === 429 || result.status === 503) {
      return (
        <PageShell>
          <EmptyState title={result.status === 404 ? t('match.notFound') : t('match.unavailable')}>
            {t('match.unavailableHint')}
          </EmptyState>
        </PageShell>
      );
    }
    return <ApiDown />;
  }
  const match = result.data;
  const queue = KNOWN_QUEUES.has(match.queueId) ? match.queueId : 'other';

  const labels = (team: string, win: boolean | undefined): ScoreboardLabels => ({
    team,
    result: win === undefined ? '' : t(win ? 'summoner.win' : 'summoner.loss'),
    you: t('match.you'),
    items: t('match.items'),
    trinket: t('match.trinket'),
    spells: t('match.spells'),
    runesPrimary: t('match.runesPrimary'),
    runesSecondary: t('match.runesSecondary'),
    emptySlot: t('match.emptySlot'),
    noName: t('match.noName'),
    role: (role) => t(`roles.${role}`),
    stats: (player) =>
      t('match.stats', {
        cs: player.cs,
        gold: integer(player.goldEarned, locale),
        damage: integer(player.damageToChampions, locale),
        vision: integer(Math.round(player.visionScore), locale),
      }),
  });

  const blue = orderTeam(match.players, 100);
  const red = orderTeam(match.players, 200);
  const blueWin = blue[0]?.win;
  const redWin = red[0]?.win;

  return (
    <PageShell>
      <PageHeader
        title={t('match.title')}
        subtitle={`${t(`summoner.queue.${queue}` as 'summoner.queue.420')} · ${duration(match.durationSec)} · ${timeAgo(match.startedAt, locale)}`}
      />
      {match.source === 'archive' && (
        <p role="note" className="border-l-2 border-arc bg-arc/10 px-4 py-2 text-sm text-ink">
          {t('match.archived')}
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 tablet:grid-cols-1">
        <ScoreboardTeam
          side="blue"
          win={blueWin}
          players={blue}
          labels={labels(t('match.blue'), blueWin)}
        />
        <ScoreboardTeam
          side="red"
          win={redWin}
          players={red}
          labels={labels(t('match.red'), redWin)}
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
