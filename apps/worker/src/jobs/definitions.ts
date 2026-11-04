import { type Division, type LeagueQueueType } from '@elofy/shared';
import { type Partition } from '../pipeline/aggregate';

export const INGEST_QUEUE_NAME = 'elofy-ingest';

/** Dados de cada tipo de job (um job = uma unidade idempotente de trabalho). */
export type JobMap = {
  'sync-ddragon': Record<string, never>;
  'seed-players': { queue: LeagueQueueType; tier: string; division: Division; playerCap: number };
  'player-matches': { puuid: string; tier: string; queueId: number; count: number };
  'ingest-match': { matchId: string; tier: string; queueId: number; withTimeline: boolean };
  aggregate: { partition?: Partition };
  'sync-esports': { daysBack?: number; daysAhead?: number };
};

export type JobName = keyof JobMap;
