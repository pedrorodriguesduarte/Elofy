import { type Role } from '@elofy/shared';

export type NormalizedParticipant = {
  participantId: number;
  puuid: string;
  teamId: number;
  championId: number;
  role: Role | null;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  visionScore: number;
  goldEarned: number;
  damageToChampions: number;
  items: number[];
  trinket: number | null;
  spells: number[];
  primaryStyle: number | null;
  subStyle: number | null;
  keystone: number | null;
  /** Seleções na ordem: 4 da árvore primária, depois 2 da secundária. */
  perks: number[];
  statPerks: number[];
  skillOrder: string | null;
  startItems: number[] | null;
  buildOrder: number[] | null;
  gameName: string | null;
  tagLine: string | null;
};

export type NormalizedMatch = {
  matchId: string;
  platform: string;
  queueId: number;
  gameVersion: string;
  patch: string;
  tier: string;
  gameStartedAt: Date;
  durationSec: number;
  isRemake: boolean;
  hasTimeline: boolean;
  participants: NormalizedParticipant[];
  bans: { teamId: number; pickTurn: number; championId: number }[];
};
