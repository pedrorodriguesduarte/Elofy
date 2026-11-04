/** Partidas e timelines falsas para testes (nunca usadas em produção). */
import { type MatchDto, type ParticipantDto, type TimelineDto } from './schemas';

const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];

export function fakeParticipant(i: number, over: Partial<ParticipantDto> = {}): ParticipantDto {
  const teamId = i < 5 ? 100 : 200;
  return {
    participantId: i + 1,
    puuid: `puuid-${i}`,
    championId: 100 + i,
    teamId,
    teamPosition: ROLES[i % 5],
    win: teamId === 100,
    kills: 5,
    deaths: 3,
    assists: 7,
    totalMinionsKilled: 150,
    neutralMinionsKilled: 10,
    visionScore: 20,
    goldEarned: 11000,
    totalDamageDealtToChampions: 18000,
    item0: 3006,
    item1: 3031,
    item2: 0,
    item3: 6672,
    item4: 0,
    item5: 0,
    item6: 3340,
    summoner1Id: 14,
    summoner2Id: 4,
    perks: {
      statPerks: { offense: 5005, flex: 5008, defense: 5011 },
      styles: [
        {
          description: 'primaryStyle',
          style: 8000,
          selections: [{ perk: 8008 }, { perk: 9111 }, { perk: 9104 }, { perk: 8014 }],
        },
        { description: 'subStyle', style: 8300, selections: [{ perk: 8345 }, { perk: 8304 }] },
      ],
    },
    gameEndedInEarlySurrender: false,
    riotIdGameName: `Jogador${i}`,
    riotIdTagline: 'BR1',
    ...over,
  };
}

export function fakeMatch(
  matchId: string,
  opts: {
    participants?: ParticipantDto[];
    gameVersion?: string;
    duration?: number;
    bans?: number[];
  } = {},
): MatchDto {
  const participants =
    opts.participants ?? Array.from({ length: 10 }, (_, i) => fakeParticipant(i));
  const bans = opts.bans ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  return {
    metadata: { matchId, participants: participants.map((p) => p.puuid) },
    info: {
      gameCreation: 1_760_000_000_000,
      gameDuration: opts.duration ?? 1800,
      gameEndTimestamp: 1_760_001_800_000,
      gameVersion: opts.gameVersion ?? '16.21.712.3456',
      queueId: 420,
      platformId: 'BR1',
      participants,
      teams: [
        {
          teamId: 100,
          win: true,
          bans: bans.slice(0, 5).map((championId, k) => ({ championId, pickTurn: k + 1 })),
        },
        {
          teamId: 200,
          win: false,
          bans: bans.slice(5).map((championId, k) => ({ championId, pickTurn: k + 6 })),
        },
      ],
    },
  };
}

export function fakeTimeline(matchId: string): TimelineDto {
  const skills = [1, 3, 2, 1, 1, 4, 1, 3, 1, 3, 4, 3, 3, 2, 2, 4, 2, 2];
  return {
    metadata: { matchId },
    info: {
      frames: [
        {
          timestamp: 0,
          events: [
            { type: 'ITEM_PURCHASED', timestamp: 15_000, participantId: 1, itemId: 1055 },
            { type: 'ITEM_PURCHASED', timestamp: 16_000, participantId: 1, itemId: 2003 },
          ],
        },
        {
          timestamp: 600_000,
          events: [
            ...skills.map((skillSlot, k) => ({
              type: 'SKILL_LEVEL_UP',
              timestamp: 60_000 + k * 1000,
              participantId: 1,
              skillSlot,
              levelUpType: 'NORMAL',
            })),
            { type: 'ITEM_PURCHASED', timestamp: 400_000, participantId: 1, itemId: 6672 },
            { type: 'ITEM_PURCHASED', timestamp: 700_000, participantId: 1, itemId: 3006 },
            { type: 'ITEM_PURCHASED', timestamp: 900_000, participantId: 1, itemId: 3031 },
          ],
        },
      ],
    },
  };
}
