import { type Database } from '@elofy/db';
import { type EsportsCalendarSource } from '@elofy/esports';
import { type DdragonClient, type RiotApi } from '@elofy/riot-client';
import { type Queue } from 'bullmq';
import { type Logger } from 'pino';
import { type WorkerEnv } from '../config/env';
import { type JobMap, type JobName } from './definitions';

export type JobContext = {
  env: WorkerEnv;
  db: Database;
  riot: RiotApi | null;
  ddragon: DdragonClient;
  esports: EsportsCalendarSource;
  logger: Logger;
  enqueue: <N extends JobName>(name: N, data: JobMap[N], jobId?: string) => Promise<void>;
};

export function makeEnqueue(queue: Queue): JobContext['enqueue'] {
  return async (name, data, jobId) => {
    await queue.add(name, data, jobId ? { jobId } : {});
  };
}
