import { type Division, type LeagueQueueType, type RiotPlatform } from '@elofy/shared';
import { type Partition } from '../pipeline/aggregate';

export const INGEST_QUEUE_NAME = 'elofy-ingest';
/**
 * Manutenção (agregação, Data Dragon, calendário, profissionais) numa fila própria:
 * não fica atrás de milhares de jobs de coleta.
 */
export const MAINTENANCE_QUEUE_NAME = 'elofy-maintenance';
export const MAINTENANCE_JOBS = [
  'sync-ddragon',
  'sync-esports',
  'sync-pro-games',
  'aggregate',
] as const;

/** Dados de cada tipo de job (um job = uma unidade idempotente de trabalho). */
export type JobMap = {
  'sync-ddragon': Record<string, never>;
  // `platform` ausente = RIOT_PLATFORM (jobs antigos na fila continuam válidos).
  'seed-players': {
    queue: LeagueQueueType;
    tier: string;
    division: Division;
    playerCap: number;
    platform?: RiotPlatform;
  };
  'player-matches': {
    puuid: string;
    tier: string;
    queueId: number;
    count: number;
    platform?: RiotPlatform;
  };
  'ingest-match': {
    matchId: string;
    tier: string;
    queueId: number;
    withTimeline: boolean;
    platform?: RiotPlatform;
  };
  aggregate: { partition?: Partition };
  'sync-esports': { daysBack?: number; daysAhead?: number };
  'sync-pro-games': { daysBack?: number };
};

export type JobName = keyof JobMap;
