import { type Database } from '@elofy/db';
import { type RiotPlatform } from '@elofy/shared';
import { type EsportsCalendarSource } from '@elofy/esports';
import { type DdragonClient, type RiotApi } from '@elofy/riot-client';
import { type Queue } from 'bullmq';
import { type Logger } from 'pino';
import { type WorkerEnv } from '../config/env';
import { type MetricsRegistry } from '../metrics';
import { type JobMap, type JobName } from './definitions';

export type JobContext = {
  env: WorkerEnv;
  db: Database;
  /** Cliente da plataforma padrão (RIOT_PLATFORM). */
  riot: RiotApi | null;
  /** Cliente de outra plataforma (coleta em várias regiões). Sem chave, null. */
  riotFor?: (platform: RiotPlatform) => RiotApi | null;
  ddragon: DdragonClient;
  esports: EsportsCalendarSource;
  logger: Logger;
  /** Contadores operacionais (issue #56). Opcional: testes não precisam. */
  metrics?: MetricsRegistry;
  enqueue: <N extends JobName>(name: N, data: JobMap[N], jobId?: string) => Promise<void>;
};

export function makeEnqueue(queue: Queue): JobContext['enqueue'] {
  return async (name, data, jobId) => {
    // BullMQ recusa ":" no id. O horário ISO e o prefixo usavam esse caractere.
    await queue.add(name, data, jobId ? { jobId: jobId.replaceAll(':', '-') } : {});
  };
}
