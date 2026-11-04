import { type MatchDto, type ParticipantDto, type TimelineDto } from '@elofy/riot-client';
import { parseRole, patchFromGameVersion } from '@elofy/shared';
import { buildOrder, extractTimelineFacts, type TimelineFacts } from './timeline';
import { type NormalizedMatch, type NormalizedParticipant } from './types';

/** Partidas abaixo disso sem flag explícita também contam como remake. */
export const REMAKE_MAX_SECONDS = 300;

/**
 * gameDuration: a doc indica segundos quando gameEndTimestamp existe e milissegundos em partidas antigas.
 * TODO(riot-doc): reconfirmar na referência do match-v5.
 */
export function durationSeconds(info: MatchDto['info']): number {
  return info.gameEndTimestamp !== undefined
    ? info.gameDuration
    : Math.round(info.gameDuration / 1000);
}

function finalItems(p: ParticipantDto): { items: number[]; trinket: number | null } {
  const items = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].filter((id) => id > 0);
  return { items, trinket: p.item6 > 0 ? p.item6 : null };
}

function normalizeParticipant(
  p: ParticipantDto,
  facts: TimelineFacts | undefined,
): NormalizedParticipant {
  const { items, trinket } = finalItems(p);
  const [primary, sub] = p.perks.styles;
  const primaryPerks = primary?.selections.map((s) => s.perk) ?? [];
  const subPerks = sub?.selections.map((s) => s.perk) ?? [];
  const stat = p.perks.statPerks;

  return {
    participantId: p.participantId,
    puuid: p.puuid,
    teamId: p.teamId,
    championId: p.championId,
    role: parseRole(p.teamPosition),
    win: p.win,
    kills: p.kills,
    deaths: p.deaths,
    assists: p.assists,
    cs: (p.totalMinionsKilled ?? 0) + (p.neutralMinionsKilled ?? 0),
    visionScore: p.visionScore ?? 0,
    goldEarned: p.goldEarned ?? 0,
    damageToChampions: p.totalDamageDealtToChampions ?? 0,
    items,
    trinket,
    spells: [p.summoner1Id, p.summoner2Id].sort((a, b) => a - b),
    primaryStyle: primary?.style ?? null,
    subStyle: sub?.style ?? null,
    keystone: primaryPerks[0] ?? null,
    perks: [...primaryPerks, ...subPerks],
    statPerks: stat ? [stat.offense, stat.flex, stat.defense] : [],
    skillOrder: facts?.skillOrder ?? null,
    startItems: facts ? facts.startItems : null,
    buildOrder: facts ? buildOrder(items, facts.purchases) : null,
    gameName: p.riotIdGameName ?? null,
    tagLine: p.riotIdTagline ?? null,
  };
}

/** Converte a resposta do match-v5 (+ timeline opcional) para o formato do banco. */
export function normalizeMatch(
  match: MatchDto,
  tier: string,
  timeline: TimelineDto | null,
): NormalizedMatch {
  const { info } = match;
  const patch = patchFromGameVersion(info.gameVersion);
  if (!patch) throw new Error(`gameVersion inválida em ${match.metadata.matchId}`);

  const facts = timeline ? extractTimelineFacts(timeline) : null;
  const durationSec = durationSeconds(info);
  const isRemake =
    info.participants.some((p) => p.gameEndedInEarlySurrender === true) ||
    durationSec < REMAKE_MAX_SECONDS;

  return {
    matchId: match.metadata.matchId,
    platform: info.platformId.toUpperCase(),
    queueId: info.queueId,
    gameVersion: info.gameVersion,
    patch,
    tier,
    gameStartedAt: new Date(info.gameCreation),
    durationSec,
    isRemake,
    hasTimeline: timeline !== null,
    participants: info.participants.map((p) =>
      normalizeParticipant(p, facts?.get(p.participantId)),
    ),
    bans: info.teams.flatMap((t) =>
      t.bans
        .filter((b) => b.championId > 0)
        .map((b) => ({ teamId: t.teamId, pickTurn: b.pickTurn, championId: b.championId })),
    ),
  };
}
