import { type LeagueEntryDto, type MatchDto } from '@elofy/riot-client';
import {
  ALL_TIERS,
  type Gap,
  type MatchDetail,
  type MatchSummary,
  MATCH_QUEUE_IDS,
  type Metrics,
  parseRole,
  type RankEntry,
  type Role,
} from '@elofy/shared';
import { type Catalog } from '../stats/catalog';

/** Mesma regra do worker: rendição antecipada ou < 5 min. */
const REMAKE_MAX_SECONDS = 300;

function durationSec(info: MatchDto['info']): number {
  return info.gameEndTimestamp !== undefined
    ? info.gameDuration
    : Math.round(info.gameDuration / 1000);
}

/** Resumo de uma partida do ponto de vista do jogador (null se ele não estiver nela). */
export function summarizeMatch(
  match: MatchDto,
  puuid: string,
  catalog: Catalog,
): MatchSummary | null {
  const me = match.info.participants.find((p) => p.puuid === puuid);
  if (!me) return null;
  const duration = durationSec(match.info);
  const teamKills = match.info.participants
    .filter((p) => p.teamId === me.teamId)
    .reduce((s, p) => s + p.kills, 0);
  const champion = catalog.champion(me.championId);
  const items = [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5, me.item6]
    .filter((id) => id > 0)
    .map((id) => catalog.asset('item', id));
  const keystoneId = me.perks.styles[0]?.selections[0]?.perk;

  return {
    matchId: match.metadata.matchId,
    queueId: match.info.queueId,
    startedAt: new Date(match.info.gameCreation).toISOString(),
    durationSec: duration,
    remake: me.gameEndedInEarlySurrender === true || duration < REMAKE_MAX_SECONDS,
    win: me.win,
    champion: { id: champion.id, slug: champion.slug, name: champion.name, image: champion.image },
    role: parseRole(me.teamPosition),
    kills: me.kills,
    deaths: me.deaths,
    assists: me.assists,
    cs: (me.totalMinionsKilled ?? 0) + (me.neutralMinionsKilled ?? 0),
    visionScore: me.visionScore ?? 0,
    goldEarned: me.goldEarned ?? 0,
    damageToChampions: me.totalDamageDealtToChampions ?? 0,
    killParticipation: teamKills > 0 ? (me.kills + me.assists) / teamKills : 0,
    items,
    spells: [me.summoner1Id, me.summoner2Id].map((id) => catalog.asset('spell', id)),
    keystone: keystoneId ? catalog.asset('rune', keystoneId) : null,
  };
}

/** Os dez jogadores da partida, sem PUUID. `you` marca quem pediu o detalhe. */
export function presentMatch(match: MatchDto, puuid: string | null, catalog: Catalog): MatchDetail {
  return {
    matchId: match.metadata.matchId,
    queueId: match.info.queueId,
    startedAt: new Date(match.info.gameCreation).toISOString(),
    durationSec: durationSec(match.info),
    platform: match.info.platformId,
    source: 'riot',
    players: match.info.participants.map((player) => {
      const champion = catalog.champion(player.championId);
      const primary = player.perks.styles[0];
      const secondary = player.perks.styles[1];
      const keystoneId = primary?.selections[0]?.perk;
      const slot = (id: number) => (id > 0 ? catalog.asset('item', id) : null);
      const name =
        player.riotIdGameName && player.riotIdTagline
          ? `${player.riotIdGameName}#${player.riotIdTagline}`
          : null;
      return {
        teamId: player.teamId,
        you: puuid !== null && player.puuid === puuid,
        name,
        champion: {
          id: champion.id,
          slug: champion.slug,
          name: champion.name,
          image: champion.image,
        },
        role: parseRole(player.teamPosition),
        win: player.win,
        kills: player.kills,
        deaths: player.deaths,
        assists: player.assists,
        cs: (player.totalMinionsKilled ?? 0) + (player.neutralMinionsKilled ?? 0),
        visionScore: player.visionScore ?? 0,
        goldEarned: player.goldEarned ?? 0,
        damageToChampions: player.totalDamageDealtToChampions ?? 0,
        level: player.champLevel ?? null,
        items: [
          player.item0,
          player.item1,
          player.item2,
          player.item3,
          player.item4,
          player.item5,
        ].map(slot),
        trinket: slot(player.item6),
        spells: [player.summoner1Id, player.summoner2Id].map((id) => catalog.asset('spell', id)),
        keystone: keystoneId ? catalog.asset('rune', keystoneId) : null,
        primaryStyle: primary ? catalog.asset('rune_style', primary.style) : null,
        secondaryStyle: secondary ? catalog.asset('rune_style', secondary.style) : null,
        runes: [...(primary?.selections ?? []), ...(secondary?.selections ?? [])].map((perk) =>
          catalog.asset('rune', perk.perk),
        ),
      };
    }),
  };
}

/** Médias por partida (ignora remakes). */
export function averageMetrics(
  matches: MatchSummary[],
): (Metrics & { games: number; wins: number; kda: number }) | null {
  const valid = matches.filter((m) => !m.remake && m.durationSec > 0);
  if (valid.length === 0) return null;
  const n = valid.length;
  const sum = (f: (m: MatchSummary) => number) => valid.reduce((s, m) => s + f(m), 0);
  const deaths = sum((m) => m.deaths);
  return {
    games: n,
    wins: valid.filter((m) => m.win).length,
    kda: (sum((m) => m.kills) + sum((m) => m.assists)) / Math.max(1, deaths),
    csPerMin: sum((m) => (m.cs * 60) / m.durationSec) / n,
    visionPerMin: sum((m) => (m.visionScore * 60) / m.durationSec) / n,
    deaths: deaths / n,
    killParticipation: sum((m) => m.killParticipation) / n,
    damagePerMin: sum((m) => (m.damageToChampions * 60) / m.durationSec) / n,
  };
}

export function toRankEntries(entries: LeagueEntryDto[]): RankEntry[] {
  return entries
    .filter((e) => e.tier)
    .map((e) => ({
      queue: e.queueType,
      tier: e.tier ?? '',
      division: e.rank ?? null,
      leaguePoints: e.leaguePoints,
      wins: e.wins,
      losses: e.losses,
      winRate: e.wins + e.losses > 0 ? e.wins / (e.wins + e.losses) : 0,
    }));
}

export function nextTier(tier: string): string | null {
  const i = ALL_TIERS.indexOf(tier as (typeof ALL_TIERS)[number]);
  return i >= 0 && i < ALL_TIERS.length - 1 ? (ALL_TIERS[i + 1] ?? null) : null;
}

/** Função mais jogada nas ranqueadas Solo/Duo carregadas. */
export function mainRole(matches: MatchSummary[]): Role | null {
  const counts = new Map<Role, number>();
  for (const m of matches) {
    if (m.queueId === MATCH_QUEUE_IDS.RANKED_SOLO_5x5 && m.role && !m.remake)
      counts.set(m.role, (counts.get(m.role) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export type Benchmark = { metrics: Metrics | null; sample: number };

/** Diferencial "gap para o próximo elo": suas métricas × média do seu elo e do elo acima. */
export function buildGap(
  matches: MatchSummary[],
  ranks: RankEntry[],
  bench: (tier: string, role: Role) => Benchmark,
): Gap | null {
  const solo = ranks.find((r) => r.queue === 'RANKED_SOLO_5x5');
  const role = mainRole(matches);
  if (!solo || !role) return null;
  const mine = averageMetrics(
    matches.filter((m) => m.queueId === MATCH_QUEUE_IDS.RANKED_SOLO_5x5 && m.role === role),
  );
  if (!mine) return null;
  const next = nextTier(solo.tier);
  const current = bench(solo.tier, role);
  const above = next ? bench(next, role) : { metrics: null, sample: 0 };
  const { games, wins: _w, kda: _k, ...you } = mine;
  return {
    role,
    currentTier: solo.tier,
    nextTier: next,
    you,
    youGames: games,
    current: current.metrics,
    currentSample: current.sample,
    next: above.metrics,
    nextSample: above.sample,
  };
}
